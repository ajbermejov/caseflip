// Local stdin/stdout runner for the four frozen stress tasks only.
import Foundation
import FoundationModels

@main struct AppleRunner {
    static func main() async throws {
        let prompt = String(decoding:FileHandle.standardInput.readDataToEndOfFile(),as:UTF8.self)
        let model = SystemLanguageModel.default
        guard case .available = model.availability else { exit(4) }
        let schema = try outputSchema(prompt)
        let session = LanguageModelSession(model:model)
        let options = GenerationOptions(samplingMode:.random(top: 5),temperature:0.4,maximumResponseTokens:700)
        let response = try await session.respond(to:prompt,schema:schema,options:options)
        print(response.content.jsonString)
    }
}
