require 'fileutils'
require 'json'
require 'optparse'
require 'tmpdir'
require 'xcodeproj'

device = ENV['IOS_UDID']
audit = false
presented = false
controls = false
bundle = nil
OptionParser.new do |args|
  args.on('--device UDID') { |id| device = id }
  args.on('--audit') { audit = true }
  args.on('--presented') { presented = true }
  args.on('--controls') { controls = true }
  args.on('--result PATH') { |path| bundle = File.expand_path(path) }
end.parse!
abort 'Pass --device <simulator UDID> with the standalone demo installed.' unless device&.match?(/\A[\da-f-]{36}\z/i)
abort 'Use --presented with --audit.' if presented && !audit
abort 'Use --controls on its own with --audit.' if controls && (!audit || presented || !ARGV.empty?)
abort 'Use --audit to specify individual screens.' unless audit || ARGV.empty?
abort 'Use a new .xcresult path.' if bundle && (!bundle.end_with?('.xcresult') || File.exist?(bundle))

# Generate just the XCTest runner outside the Expo project. It targets the
# app already installed on this simulator and never provisions a device.
Dir.mktmpdir('headless-ui-xctest-') do |dir|
  name = if controls
           'ControlStates'
         elsif audit
           'PreviewAudit'
         else
           'Gestures'
         end
  FileUtils.cp(File.join(__dir__, name + '.swift'), dir)
  project = Xcodeproj::Project.new(File.join(dir, name + '.xcodeproj'))
  target = project.new_target(:ui_test_bundle, name, :ios, '17.0')
  target.add_file_references([project.main_group.new_file(name + '.swift')])
  if audit && !controls
    entries = JSON.parse(File.read(File.join(__dir__, '../../examples/catalog.json')))
    known = ['catalog', 'trip'] + entries.map { |entry| entry.fetch('id') }
    screens = ARGV.empty? && !presented ? known : ARGV.uniq
    unknown = screens - known
    abort "Unknown screens: #{unknown.join(', ')}" unless unknown.empty?
    File.write(File.join(dir, 'Screens.swift'), <<~SWIFT)
      let screens: [String] = #{JSON.generate(screens)}
      let presented = #{presented}
    SWIFT
    target.add_file_references([project.main_group.new_file('Screens.swift')])
  end
  target.build_configurations.each do |config|
    config.build_settings.merge!(
      'GENERATE_INFOPLIST_FILE' => 'YES',
      'PRODUCT_BUNDLE_IDENTIFIER' => 'dev.headlessui.demo.' + name,
      'SWIFT_VERSION' => '5.0',
      'TARGETED_DEVICE_FAMILY' => '1,2'
    )
  end
  project.save
  scheme = Xcodeproj::XCScheme.new
  scheme.add_build_target(target, false)
  scheme.add_test_target(target)
  scheme.save_as(project.path, name, true)
  result = bundle ? ['-resultBundlePath', bundle] : []
  success = system('xcodebuild', '-project', project.path.to_s, '-scheme', name,
                   '-destination', "platform=iOS Simulator,id=#{device}",
                   '-derivedDataPath', File.join(dir, 'build'), '-parallel-testing-enabled', 'NO',
                   '-jobs', '2', *result, 'test')
  exit 1 unless success
end
