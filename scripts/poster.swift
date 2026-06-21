import AVFoundation
import AppKit
import Foundation

guard CommandLine.arguments.count >= 3 else {
    print("usage: poster.swift <input.mp4> <output.jpg> [seconds]")
    exit(2)
}
let input = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])
let seconds = CommandLine.arguments.count >= 4 ? Double(CommandLine.arguments[3]) ?? 1.0 : 1.0

let asset = AVURLAsset(url: input)
let gen = AVAssetImageGenerator(asset: asset)
gen.appliesPreferredTrackTransform = true
gen.maximumSize = CGSize(width: 960, height: 540)

let time = CMTime(seconds: seconds, preferredTimescale: 600)
do {
    let cg = try gen.copyCGImage(at: time, actualTime: nil)
    let rep = NSBitmapImageRep(cgImage: cg)
    guard let data = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.8]) else {
        print("no data"); exit(1)
    }
    try data.write(to: output)
    print("ok")
} catch {
    print("error: \(error.localizedDescription)")
    exit(1)
}
