Pod::Spec.new do |s|
  s.name           = 'ReadingModel'
  s.version        = '0.1.0'
  s.summary        = 'The reading model bundled with the app'
  s.description    = s.summary
  s.author         = 'Hemea'
  s.homepage       = 'https://github.com/yhallouard/LaBI'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '18.0' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files   = '*.swift'
  s.resource_bundles = { 'ReadingModel' => ['model/*.{onnx,json}'] }
end
