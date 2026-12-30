package expo.modules.readingmodel

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class ReadingModelModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ReadingModel")

    AsyncFunction("getModel") {
      val context = requireNotNull(appContext.reactContext)
      val assets = context.assets
      val names = assets.list("")?.toList().orEmpty()
      if ("model.onnx" !in names || "meta.json" !in names) {
        return@AsyncFunction null
      }
      // ONNX Runtime veut un fichier : l'asset est recopié à chaque mise à jour de l'app.
      val installed = context.packageManager
        .getPackageInfo(context.packageName, 0).lastUpdateTime
      val model = File(context.filesDir, "reading-model-$installed.onnx")
      if (!model.exists()) {
        context.filesDir.listFiles { file -> file.name.startsWith("reading-model-") }
          ?.forEach { it.delete() }
        val partial = File(context.filesDir, "reading-model.partial")
        assets.open("model.onnx").use { input ->
          partial.outputStream().use { input.copyTo(it) }
        }
        check(partial.renameTo(model)) { "Cannot install the reading model" }
      }
      mapOf(
        "modelPath" to model.absolutePath,
        "metaJson" to assets.open("meta.json").bufferedReader().use { it.readText() }
      )
    }
  }
}
