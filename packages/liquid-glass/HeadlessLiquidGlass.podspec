require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |spec|
  spec.name = "HeadlessLiquidGlass"
  spec.version = package["version"]
  spec.summary = package["description"]
  spec.homepage = "https://www.npmjs.com/package/react-native-headless-ui-liquid-glass"
  spec.license = { :type => "MIT", :file => "LICENSE" }
  spec.authors = "react-native-headless-ui contributors"
  spec.source = { :http => "https://registry.npmjs.org/react-native-headless-ui-liquid-glass/-/react-native-headless-ui-liquid-glass-#{spec.version}.tgz" }
  spec.platforms = { :ios => min_ios_version_supported }
  spec.source_files = "ios/**/*.{h,mm}"
  install_modules_dependencies(spec)
end
