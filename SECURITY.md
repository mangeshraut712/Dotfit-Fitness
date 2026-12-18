# Security policy

## Reporting a security concern

Use the project's published private reporting channel. If none is listed, use GitHub's **Report a vulnerability** option when available or contact a maintainer privately. Include the affected version, the relevant component, and the expected and observed behavior. Remove credentials and personal data before sharing any evidence.

## Security review guidelines

- Keep staff operations separate from public booking access.
- Check that changes preserve access controls and keep each user's data isolated. For permission changes, look for tests covering both allowed and denied requests.
- Check how new inputs reach file operations, queries, rendered output, and external services. Use the project's validation and safe handling patterns.
- Keep credentials and personal data out of logs, examples, fixtures, and build artifacts. Review changes to dependencies and CI permissions for unnecessary access.
- Use synthetic data for verification. If a finding involves sensitive information, describe the impact privately through the project's reporting process and omit confidential details from public comments.
