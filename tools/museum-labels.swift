// Optional, local caption recognition for the Seitz review guide.
// Run with the paths of the downloaded JPEGs. No network requests.
import Foundation
import Vision

struct Label: Codable {
    var text: String
    var box: [Double]
    var confidence: Float
}
for name in CommandLine.arguments.dropFirst() {
  do {
    let source = URL(fileURLWithPath: name)
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false
    request.minimumTextHeight = 0.002
    request.recognitionLanguages = ["en-US"]
    let handler = VNImageRequestHandler(url: source, options: [:])
    try handler.perform([request])
    let boxes = (request.results ?? []).compactMap { item -> Label? in
        guard let best = item.topCandidates(1).first else { return nil }
        let p = item.boundingBox
        return Label(text: best.string, box: [p.minX, 1-p.maxY, p.width, p.height], confidence: best.confidence)
    }
    try JSONEncoder().encode(boxes).write(to: source.appendingPathExtension("labels.json"))
    print(name, boxes.count)
  } catch {
    print("Could not read", name, error.localizedDescription)
    exit(1)
  }
}
