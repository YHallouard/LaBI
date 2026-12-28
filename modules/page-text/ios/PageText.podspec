Pod::Spec.new do |s|
  s.name           = 'PageText'
  s.version        = '0.1.0'
  s.summary        = 'Words and boxes of a PDF page or an image'
  s.description    = s.summary
  s.author         = 'Hemea'
  s.homepage       = 'https://github.com/yhallouard/LaBI'
  s.license        = 'UNLICENSED'
  s.platforms      = { :ios => '18.0' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks     = 'PDFKit', 'Vision'
  s.source_files   = '**/*.swift'
end
