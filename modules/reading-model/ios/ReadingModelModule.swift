import ExpoModulesCore

public class ReadingModelModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReadingModel")

    AsyncFunction("getModel") { () -> [String: String]? in
      let own = Bundle(for: ReadingModelModule.self)
      guard
        let url = own.url(forResource: "ReadingModel", withExtension: "bundle"),
        let bundle = Bundle(url: url),
        let model = bundle.path(forResource: "model", ofType: "onnx"),
        let meta = bundle.path(forResource: "meta", ofType: "json")
      else { return nil }
      return ["modelPath": model, "metaJson": try String(contentsOfFile: meta, encoding: .utf8)]
    }
  }
}
