# `download.onnxruntime.ai`, d'où CocoaPods tire ce pod, présente un mauvais
# certificat (microsoft/onnxruntime#34408). La même bibliothèque est prise ici
# dans le paquet NuGet de Microsoft, empreinte figée. À retirer une fois réparé.
Pod::Spec.new do |spec|
  spec.name = "onnxruntime-c"
  spec.version = "1.24.3"
  spec.summary = "ONNX Runtime pour iOS (paquet NuGet de Microsoft)"
  spec.homepage = "https://github.com/microsoft/onnxruntime"
  spec.license = { :type => "MIT", :file => "LICENSE" }
  spec.author = "Microsoft"
  spec.source = {
    :http => "https://api.nuget.org/v3-flatcontainer/microsoft.ml.onnxruntime/#{spec.version}/microsoft.ml.onnxruntime.#{spec.version}.nupkg",
    :type => "zip",
    :sha256 => "e4ab3b236c1b803e1e7167fe9a75caa1b82a2fd4ae82abbd130937c07517bcdb",
  }
  spec.prepare_command = <<-CMD
    unzip -o -q runtimes/ios/native/onnxruntime.xcframework.zip
    mkdir -p Headers
    cp onnxruntime.xcframework/ios-arm64/onnxruntime.framework/Headers/*.h Headers/
  CMD
  spec.platform = :ios, "15.1"
  spec.static_framework = true
  spec.vendored_frameworks = "onnxruntime.xcframework"
  spec.source_files = "Headers/*.h"
  spec.public_header_files = "Headers/*.h"
  spec.libraries = "c++"
  spec.weak_framework = "CoreML"
end
