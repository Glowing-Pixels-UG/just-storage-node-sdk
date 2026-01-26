# Contributing to JustStorage Node.js SDK

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the project.

## Code of Conduct

This project adheres to a Code of Conduct. By participating, you are expected to uphold this code.

## Getting Started

### Prerequisites

- Node.js >= 24
- npm >= 10

### Setup Development Environment

```bash
# Clone the repository
git clone https://github.com/Glowing-Pixels-UG/just-storage-node-sdk.git
cd just-storage-node-sdk

# Install dependencies
npm install

# Run tests
npm test

# Run linter
npm run lint

# Build the package
npm run build
```

## Development Workflow

### 1. Create a Branch

```bash
git checkout -b feature/your-feature-name
# or
git checkout -b fix/your-bug-fix
```

### 2. Make Changes

- Write clean, readable code
- Follow existing code style
- Add tests for new features
- Update documentation as needed

### 3. Test Your Changes

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Check coverage
npm run test:coverage

# Run linter
npm run lint

# Type check
npm run typecheck
```

### 4. Commit Your Changes

We use conventional commits for clear changelog generation:

```bash
git commit -m "feat: add multipart upload support"
git commit -m "fix: correct retry logic for 429 errors"
git commit -m "docs: update streaming examples"
```

**Commit Types:**

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `test:` - Adding or updating tests
- `refactor:` - Code refactoring
- `perf:` - Performance improvements
- `chore:` - Build process or tooling changes

### 5. Submit a Pull Request

1. Push your branch to GitHub
2. Open a pull request against `main`
3. Fill out the PR template
4. Wait for review and address feedback

## Coding Standards

### TypeScript

- Use strict TypeScript settings
- Avoid `any` types
- Document public APIs with JSDoc
- Use meaningful variable names

### Code Style

- Follow existing code style (enforced by Prettier)
- Maximum line length: 100 characters
- Use single quotes for strings
- Add trailing commas

### Testing

- Write unit tests for all new code
- Aim for 80%+ coverage
- Use descriptive test names
- Test error conditions

**Example:**

```typescript
import { describe, it, expect } from 'vitest';

describe('RetryHandler', () => {
  it('should retry on network errors', async () => {
    // Test implementation
  });

  it('should not retry on 4xx errors', async () => {
    // Test implementation
  });
});
```

## Documentation

### JSDoc Comments

All public APIs must have JSDoc comments:

```typescript
/**
 * Upload an object to storage.
 *
 * @param data - Data to upload (ReadableStream, Readable, Buffer, or Uint8Array)
 * @param options - Upload options
 * @returns Metadata about the uploaded object
 * @throws {ValidationError} If options are invalid
 * @throws {NetworkError} If network request fails
 *
 * @example
 * ```typescript
 * const object = await client.objects.upload(stream, {
 *   namespace: 'models',
 *   tenantId: 'tenant-123',
 *   key: 'model.bin',
 * });
 * ```
 */
async upload(data: UploadInput, options: UploadOptions): Promise<StoredObject>
```

### Examples

When adding new features, include an example in the `examples/` directory.

## Issue Guidelines

### Bug Reports

Include:

- SDK version
- Node.js version
- Minimal reproduction code
- Expected vs actual behavior
- Error messages/stack traces

### Feature Requests

Include:

- Use case description
- Proposed API design
- Why existing APIs don't work
- Willingness to contribute

## Pull Request Guidelines

### PR Checklist

- [ ] Tests pass (`npm test`)
- [ ] Linter passes (`npm run lint`)
- [ ] Type check passes (`npm run typecheck`)
- [ ] Coverage maintained or improved
- [ ] Documentation updated
- [ ] Examples added (if applicable)
- [ ] CHANGELOG updated (for user-facing changes)

### Review Process

1. Automated CI checks must pass
2. At least one maintainer approval required
3. No unresolved review comments
4. Branch up-to-date with main

## Release Process

Releases are automated via changesets:

1. Create changeset: `npx changeset`
2. Commit changeset file
3. Changesets creates release PR
4. Merge release PR
5. CI publishes to npm

## Questions?

- Open a GitHub Discussion
- Join our Discord (if available)
- Email: <support@glowing-pixels.com>

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
