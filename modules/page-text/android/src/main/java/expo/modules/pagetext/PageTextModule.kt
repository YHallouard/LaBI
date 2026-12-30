package expo.modules.pagetext

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.tom_roush.pdfbox.android.PDFBoxResourceLoader
import com.tom_roush.pdfbox.pdmodel.PDDocument
import com.tom_roush.pdfbox.text.PDFTextStripper
import com.tom_roush.pdfbox.text.TextPosition
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

/** Mots d'une page et leurs boîtes, origine en haut à gauche. */
class PageTextModule : Module() {
  // En dessous, la page PDF est tenue pour scannée et passée à l'OCR.
  private val minNativeWords = 5
  private val renderScale = 200f / 72f

  private val context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("PageText")

    AsyncFunction("getPageCount") { uri: String ->
      if (!isPdf(uri)) 1
      else PDDocument.load(file(uri)).use { it.numberOfPages }
    }

    AsyncFunction("extractPage") { uri: String, pageIndex: Int ->
      if (!isPdf(uri)) {
        recognize(InputImage.fromFilePath(context, Uri.fromFile(file(uri))))
      } else {
        val native = nativeWords(file(uri), pageIndex)
        if ((native["words"] as List<*>).size >= minNativeWords) native
        else recognize(InputImage.fromBitmap(render(file(uri), pageIndex), 0))
      }
    }
  }

  private fun isPdf(uri: String) = uri.lowercase().endsWith(".pdf")

  private fun file(uri: String): File {
    val parsed = Uri.parse(uri)
    return File(if (parsed.scheme == "file") requireNotNull(parsed.path) else uri)
  }

  private fun word(text: String, x0: Float, y0: Float, x1: Float, y1: Float) =
    mapOf("text" to text, "x0" to x0, "y0" to y0, "x1" to x1, "y1" to y1)

  private fun nativeWords(file: File, pageIndex: Int): Map<String, Any> {
    PDFBoxResourceLoader.init(context)
    PDDocument.load(file).use { document ->
      val page = document.getPage(pageIndex)
      val turned = page.rotation % 180 != 0
      val box = page.cropBox
      val words = mutableListOf<Map<String, Any>>()

      val stripper = object : PDFTextStripper() {
        override fun writeString(text: String, positions: MutableList<TextPosition>) {
          val letters = mutableListOf<TextPosition>()
          fun flush() {
            if (letters.isEmpty()) return
            words.add(
              word(
                letters.joinToString("") { it.unicode },
                letters.minOf { it.xDirAdj },
                letters.minOf { it.yDirAdj - it.heightDir },
                letters.maxOf { it.xDirAdj + it.widthDirAdj },
                letters.maxOf { it.yDirAdj }
              )
            )
            letters.clear()
          }
          for (position in positions) {
            if (position.unicode.isBlank()) flush() else letters.add(position)
          }
          flush()
        }
      }
      stripper.sortByPosition = true
      stripper.startPage = pageIndex + 1
      stripper.endPage = pageIndex + 1
      stripper.getText(document)

      return mapOf(
        "width" to if (turned) box.height else box.width,
        "height" to if (turned) box.width else box.height,
        "words" to words
      )
    }
  }

  private fun render(file: File, pageIndex: Int): Bitmap {
    val descriptor = ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY)
    PdfRenderer(descriptor).use { renderer ->
      renderer.openPage(pageIndex).use { page ->
        val bitmap = Bitmap.createBitmap(
          (page.width * renderScale).toInt(),
          (page.height * renderScale).toInt(),
          Bitmap.Config.ARGB_8888
        )
        bitmap.eraseColor(Color.WHITE)
        page.render(bitmap, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
        return bitmap
      }
    }
  }

  private fun recognize(image: InputImage): Map<String, Any> {
    val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
    try {
      val text = Tasks.await(recognizer.process(image))
      val words = text.textBlocks
        .flatMap { it.lines }
        .flatMap { it.elements }
        .mapNotNull { element ->
          element.boundingBox?.let {
            word(
              element.text,
              it.left.toFloat(),
              it.top.toFloat(),
              it.right.toFloat(),
              it.bottom.toFloat()
            )
          }
        }
      // Les boîtes sont rendues dans l'image redressée.
      val turned = image.rotationDegrees % 180 != 0
      return mapOf(
        "width" to if (turned) image.height else image.width,
        "height" to if (turned) image.width else image.height,
        "words" to words
      )
    } finally {
      recognizer.close()
    }
  }
}
