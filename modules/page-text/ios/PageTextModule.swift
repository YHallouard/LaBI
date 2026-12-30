import ExpoModulesCore
import PDFKit
import UIKit
import Vision

/// Mots d'une page et leurs boîtes, origine en haut à gauche.
public class PageTextModule: Module {
  /// En dessous, la page PDF est tenue pour scannée et passée à l'OCR.
  private let minNativeWords = 5
  private let renderScale: CGFloat = 200.0 / 72.0

  public func definition() -> ModuleDefinition {
    Name("PageText")

    AsyncFunction("getPageCount") { (uri: String) -> Int in
      let url = try self.fileURL(uri)
      guard url.pathExtension.lowercased() == "pdf" else { return 1 }
      return try self.document(url).pageCount
    }

    AsyncFunction("extractPage") { (uri: String, pageIndex: Int) -> [String: Any] in
      let url = try self.fileURL(uri)
      guard url.pathExtension.lowercased() == "pdf" else {
        guard let image = UIImage(contentsOfFile: url.path) else {
          throw PageTextError("The image cannot be read")
        }
        return try self.recognize(image)
      }
      guard let page = try self.document(url).page(at: pageIndex) else {
        throw PageTextError("Page \(pageIndex) is not in the document")
      }
      let native = self.nativeWords(page)
      if (native["words"] as? [[String: Any]])?.count ?? 0 >= self.minNativeWords {
        return native
      }
      let box = page.bounds(for: .cropBox)
      let turned = page.rotation % 180 != 0
      let size = CGSize(
        width: (turned ? box.height : box.width) * self.renderScale,
        height: (turned ? box.width : box.height) * self.renderScale)
      return try self.recognize(page.thumbnail(of: size, for: .cropBox))
    }
  }

  private func fileURL(_ uri: String) throws -> URL {
    if let url = URL(string: uri), url.isFileURL { return url }
    guard uri.hasPrefix("/") else { throw PageTextError("Not a local file") }
    return URL(fileURLWithPath: uri)
  }

  private func document(_ url: URL) throws -> PDFDocument {
    guard let document = PDFDocument(url: url) else {
      throw PageTextError("The PDF cannot be opened")
    }
    return document
  }

  private func wordRanges(_ text: String) -> [NSRange] {
    let pattern = try! NSRegularExpression(pattern: "\\S+")
    return pattern
      .matches(in: text, range: NSRange(location: 0, length: (text as NSString).length))
      .map(\.range)
  }

  private func word(_ text: String, _ rect: CGRect) -> [String: Any] {
    ["text": text, "x0": rect.minX, "y0": rect.minY, "x1": rect.maxX, "y1": rect.maxY]
  }

  private func nativeWords(_ page: PDFPage) -> [String: Any] {
    let box = page.bounds(for: .cropBox)
    let turned = page.rotation % 180 != 0
    let width = turned ? box.height : box.width
    let height = turned ? box.width : box.height
    let toDisplay = page.transform(for: .cropBox)
    let text = page.string ?? ""
    let words: [[String: Any]] = wordRanges(text).compactMap { range in
      guard let selection = page.selection(for: range) else { return nil }
      let shown = selection.bounds(for: page).applying(toDisplay)
      let flipped = CGRect(
        x: shown.minX, y: height - shown.maxY, width: shown.width, height: shown.height)
      return word((text as NSString).substring(with: range), flipped)
    }
    return ["width": width, "height": height, "words": words]
  }

  private func recognize(_ image: UIImage) throws -> [String: Any] {
    // Redessiner applique l'orientation EXIF.
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    let size = CGSize(
      width: image.size.width * image.scale, height: image.size.height * image.scale)
    let upright = UIGraphicsImageRenderer(size: size, format: format).image { _ in
      image.draw(in: CGRect(origin: .zero, size: size))
    }
    guard let cgImage = upright.cgImage else { throw PageTextError("The image cannot be read") }

    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false
    request.recognitionLanguages = ["fr-FR", "en-US"]
    try VNImageRequestHandler(cgImage: cgImage).perform([request])

    var words: [[String: Any]] = []
    for observation in request.results ?? [] {
      guard let candidate = observation.topCandidates(1).first else { continue }
      let line = candidate.string
      for range in wordRanges(line) {
        guard let swiftRange = Range(range, in: line),
          let found = try? candidate.boundingBox(for: swiftRange)
        else { continue }
        let box = found.boundingBox
        let pixels = CGRect(
          x: box.minX * size.width, y: (1 - box.maxY) * size.height,
          width: box.width * size.width, height: box.height * size.height)
        words.append(word(String(line[swiftRange]), pixels))
      }
    }
    return ["width": size.width, "height": size.height, "words": words]
  }
}

internal final class PageTextError: GenericException<String> {
  override var reason: String { param }
}
