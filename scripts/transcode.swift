import AVFoundation
import Foundation

guard CommandLine.arguments.count >= 3 else {
    print("usage: transcode.swift <input> <output> [preset]")
    exit(2)
}
let inputPath = CommandLine.arguments[1]
let outputPath = CommandLine.arguments[2]
let presetName = CommandLine.arguments.count >= 4 ? CommandLine.arguments[3] : AVAssetExportPresetMediumQuality

let inputURL = URL(fileURLWithPath: inputPath)
let outputURL = URL(fileURLWithPath: outputPath)
if FileManager.default.fileExists(atPath: outputPath) {
    try? FileManager.default.removeItem(at: outputURL)
}

let asset = AVURLAsset(url: inputURL)
guard let session = AVAssetExportSession(asset: asset, presetName: presetName) else {
    print("failed to create export session for preset \(presetName)")
    exit(1)
}
session.outputURL = outputURL
session.outputFileType = .mp4
session.shouldOptimizeForNetworkUse = true

let semaphore = DispatchSemaphore(value: 0)
session.exportAsynchronously {
    semaphore.signal()
}
semaphore.wait()

switch session.status {
case .completed:
    let attrs = try? FileManager.default.attributesOfItem(atPath: outputPath)
    let size = attrs?[.size] as? UInt64 ?? 0
    print("ok \(size)")
    exit(0)
case .failed:
    print("failed: \(session.error?.localizedDescription ?? "unknown")")
    exit(1)
case .cancelled:
    print("cancelled")
    exit(1)
default:
    print("status: \(session.status.rawValue)")
    exit(1)
}
