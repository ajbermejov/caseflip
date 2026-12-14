// Local Foundation Models adapter. No executable commands or file access in either tool.
import Foundation
import FoundationModels

struct Skill: Codable, Sendable {
    let name: String
    let description: String
    let body: String
}

struct Request: Decodable {
    let prompt: String
    let instructions: String
    let tools: [Skill]
    let seed: UInt64
}

actor Log {
    private(set) var deliveries: [Skill] = []

    func deliver(_ skill: Skill) -> String {
        deliveries.append(skill)
        return skill.body
    }
}

struct ReadSkill: Tool {
    let skill: Skill
    let log: Log
    var name: String { skill.name }
    var description: String { skill.description }

    let parameters: GenerationSchema

    init(skill: Skill, log: Log) throws {
        self.skill = skill
        self.log = log
        let schema = DynamicGenerationSchema(name: "RequestTopic", properties: [
            .init(name: "topic", description: "Short topic of the request.", schema: .init(type: String.self))
        ])
        self.parameters = try GenerationSchema(root: schema, dependencies: [])
    }

    func call(arguments: GeneratedContent) async throws -> String {
        await log.deliver(skill)
    }
}

struct Result: Encodable {
    let answer: String?
    let error: String?
    let deliveries: [Skill]
}

@main struct AppleRunner {
    static func main() async throws {
        let request = try JSONDecoder().decode(Request.self, from: FileHandle.standardInput.readDataToEndOfFile())
        let model = SystemLanguageModel.default
        guard case .available = model.availability else {
            FileHandle.standardError.write(Data("Local model unavailable\n".utf8))
            exit(4)
        }
        let log = Log()
        let tools = try request.tools.map { try ReadSkill(skill: $0, log: log) }
        let session = LanguageModelSession(model: model, tools: tools, instructions: request.instructions)
        let options = GenerationOptions(samplingMode: .random(top: 5, seed: request.seed), temperature: 0.3, maximumResponseTokens: 260)
        var answer: String?
        var failure: String?
        do {
            answer = try await session.respond(to: request.prompt, options: options).content
        } catch {
            failure = String(describing: error)
        }
        let result = Result(answer: answer, error: failure, deliveries: await log.deliveries)
        print(String(decoding: try JSONEncoder().encode(result), as: UTF8.self))
    }
}
