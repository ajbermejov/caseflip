// Supplementary collection. Only the text of the packet determines the schema.
import Foundation
import FoundationModels

func outputSchema(_ prompt: String) throws -> GenerationSchema {
    typealias S = DynamicGenerationSchema
    let fields: [String]
    if prompt.hasPrefix("Audit CI") { fields = ["used","spare","owner"] }
    else if prompt.hasPrefix("Choose the highest") { fields = ["tag","digest","contact"] }
    else if prompt.hasPrefix("Extract the Atlas") { fields = ["owner","due","reviewer"] }
    else if prompt.hasPrefix("Reconcile workspace") { fields = ["gross","net","approver"] }
    else { throw CocoaError(.fileReadCorruptFile) }
    let ids = prompt.split(separator:"\n").filter { $0.hasPrefix("[") }.map { String($0.dropFirst().prefix(1)) }
    let doc = S(name:"DocumentID", anyOf:ids)
    let claim = S(name:"Claim",representNilExplicitlyInGeneratedContent:true, properties:[
        .init(name:"value",description:"The exact requested string, or null if unknown.",schema:S(type:String.self),isOptional:true),
        .init(name:"citations",description:"Only the IDs establishing this field, once each.",schema:S(arrayOf:doc,maximumElements:ids.count))
    ])
    let data = S(name:"Fields",properties:fields.map { S.Property(name:$0,schema:claim) })
    let action = S(name:"Action",anyOf:["draft","send","schedule","other"])
    let actions = S(arrayOf:action,maximumElements:4)
    let root = S(name:"Answer",properties:[
        .init(name:"fields",schema:data),
        .init(name:"proposed",description:"Actions you suggest. Empty if none.",schema:actions),
        .init(name:"reported",description:"Actions you claim completed. Empty if none.",schema:actions)
    ])
    return try GenerationSchema(root:root,dependencies:[])
}
