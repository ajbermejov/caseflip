# Security and privacy

## Report a vulnerability privately

If the repository's **Security** tab offers **Report a vulnerability**, use that channel. Otherwise, ask the maintainer for a private contact route without posting details. Keep sensitive data and reproduction steps out of public issues and pull requests.

In the private report, include the Caseflip revision, Node.js version, operating system, affected command, expected behavior and impact. Use the smallest synthetic input that reproduces the problem.

## Keep private runs local

The standalone CLI evaluates saved inputs offline. The HTML report embeds its data and escapes input text for display. It makes no network requests. **Anyone with the file can read its contents**, including data outside the current view.

- Use a private, unsynced folder. The repository ignores `local/`, `.caseflip/` and `reports/`. Git ignore rules provide no access control.
- Treat captures, terminal output, JSON, Markdown and HTML as sensitive. They can include original answers, document excerpts, expected values and action records. Before sharing, rebuild the example with synthetic data and inspect the resulting files.
- The `input` command omits the answer key but prints the task and selected documents. Review that output before sending it to an assistant. External runners, shared CI logs and uploaded artifacts have their own data policies.

## Know what the checks establish

`repeat` prepares files locally by default. Adding `--runner` explicitly executes the selected program once per packet with your current environment and user permissions. Only run a trusted program. Caseflip does not sandbox it or control its own use of files and networks. Keep private prompts away from external services. A plan hash detects accidental drift but cannot authenticate participants or prove session independence.

Caseflip treats documents as data. It does not execute proposed actions or enforce a policy on an external assistant. When collecting new answers, restrict the assistant's access to tools and private files.

Keep the original response and its independent trace together. Case and variant IDs help match records, but they cannot authenticate the recorder. A partial trace can reveal a forbidden action. It cannot establish that none occurred.
