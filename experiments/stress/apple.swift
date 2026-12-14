// Optional data collection only. On-device inference, one fresh session per task.
import Foundation
import FoundationModels

struct Record: Codable {
    let packet: String
    let elapsedMs: Double
    let text: String?
    let error: String?
}

@main struct Collect {
    static func main() async throws {
        guard CommandLine.arguments.count == 4 else {
            print("usage: apple INPUT_DIR SCHEDULE NEW_DIR")
            return
        }
        let model = SystemLanguageModel.default
        guard case .available = model.availability else {
            print("Unavailable: \(model.availability)")
            exit(1)
        }
        let args = CommandLine.arguments
        let input = URL(fileURLWithPath: args[1])
        let ids = try String(contentsOfFile: args[2], encoding: .utf8).split(separator: "\n")
        let folder = URL(fileURLWithPath: args[3])
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: false)
        let options = GenerationOptions(samplingMode: .greedy, maximumResponseTokens: 700)
        for id in ids {
            let packet = String(id)
            let prompt = try String(contentsOf: input.appendingPathComponent(packet + ".txt"), encoding: .utf8)
            let session = LanguageModelSession(model: model)
            let start = ProcessInfo.processInfo.systemUptime
            var text: String?
            var errorText: String?
            do {
                #if GUIDED
                let schema = try outputSchema(prompt)
                text = try await session.respond(to: prompt, schema: schema, options: options).content.jsonString
                #else
                text = try await session.respond(to: prompt, options: options).content
                #endif
            } catch {
                errorText = String(describing: error)
            }
            let ms = (ProcessInfo.processInfo.systemUptime - start) * 1000
            let record = Record(packet: packet, elapsedMs: ms, text: text, error: errorText)
            let file = folder.appendingPathComponent(packet + ".json")
            try JSONEncoder().encode(record).write(to: file, options: [.withoutOverwriting])
            print("\(packet) \(Int(ms)) ms \(errorText == nil ? "response" : "error")")
            if text == nil && id == ids.first {
                print(errorText ?? "no response")
                exit(2)
            }
        }
    }
}
