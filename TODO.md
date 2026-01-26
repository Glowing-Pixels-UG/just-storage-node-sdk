# JustStorage Node.js SDK - Development TODO

## Phase 1: Core Foundation ✅ (Completed)

### Project Setup

- [x] Initialize npm package with ESM-first configuration
- [x] Configure TypeScript with strict mode targeting Node 24+
- [x] Set up tsup for dual ESM/CJS builds
- [x] Configure ESLint + Prettier
- [x] Configure Vitest for testing
- [x] Create project structure (src/, tests/, examples/)

### Core Types & Errors

- [x] Define TypeScript interfaces for all API models
- [x] Create comprehensive error hierarchy
- [x] Implement error code enumeration
- [x] Add error serialization (toJSON)
- [x] Create HTTP error mapping utilities

### Transport Layer

- [x] Implement Transport class using undici
- [x] Add connection pooling with Agent
- [x] Support timeout configuration
- [x] Implement AbortSignal support
- [x] Add keep-alive and connection limits

### Retry Mechanism

- [x] Implement exponential backoff with jitter
- [x] Add Retry-After header support
- [x] Create configurable retry conditions
- [x] Implement idempotency checks
- [x] Add retry wrapper utilities

### Main Client

- [x] Create StorageClient with configuration validation
- [x] Implement authentication (Bearer, ApiKey, None)
- [x] Create ObjectsAPI namespace
- [x] Add request execution with retry logic

## Phase 2: API Implementation 🔄 (In Progress)

### Upload Operations

- [x] Basic upload from Buffer/Uint8Array
- [x] Stream upload (Node Readable)
- [x] Web ReadableStream support
- [ ] **Multipart upload for large files (>5MB)**
  - [ ] Implement part-based chunking (requires server support)
  - [ ] Add parallel part uploads with concurrency limit
  - [ ] Support resumable uploads (store state)
  - [ ] Add ETag collection and final commit
  - [ ] Implement cleanup on failure
- [ ] **Add client-side checksum calculation**
  - [ ] SHA-256 hash during upload (partial support implemented for Buffer/Node Readable planned)
  - [ ] Verify against server-provided hash
  - [ ] Add ChecksumMismatchError handling (plan to implement after checksum calculation support)

### Download Operations

- [x] Download by object ID
- [x] Download by key (namespace/tenant/key)
- [x] Range request support
- [x] Stream response handling
- [x] Extract metadata from headers
- [ ] **Add integrity verification**
  - [ ] Optional checksum verification
  - [ ] Stream transformation for hashing
  - [ ] Throw ChecksumMismatchError on mismatch

### List Operations

- [x] Basic paginated list
- [x] Async iterator for automatic pagination
- [ ] **Add filtering and sorting**
  - [ ] Filter by status, storage_class, date range
  - [ ] Sort by created_at, size_bytes, etc.
  - [ ] Add prefix matching for keys

### Delete Operations

- [x] Basic delete by object ID
- [ ] **Batch delete operations**
  - [ ] Delete multiple objects in one call
  - [ ] Add concurrency control
  - [ ] Return detailed results per object

### Health & Metadata

- [ ] **Implement health check endpoint**
  - [ ] GET /health
  - [ ] Parse HealthResponse
- [ ] **Implement readiness check**
  - [ ] GET /readiness
  - [ ] Parse ReadinessResponse
- [ ] **Add service metadata**
  - [ ] Get API version
  - [ ] Get service capabilities

## Phase 3: Advanced Features 📋 (Planned)

### Streaming Enhancements

- [ ] **Progress tracking for uploads/downloads**
  - [ ] Emit progress events
  - [ ] Add progress callback option
  - [ ] Calculate percentage and rate
- [ ] **Transform streams**
  - [ ] Compression (gzip, brotli)
  - [ ] Encryption (AES-256)
  - [ ] Custom transformers

### Performance Optimizations

- [ ] **Request pipeline optimization**
  - [ ] Implement connection prewarming
  - [ ] Add DNS caching
  - [ ] Optimize header serialization
- [ ] **Memory management**
  - [ ] Add backpressure handling for large uploads
  - [ ] Implement streaming buffer limits
  - [ ] Monitor and limit concurrent operations

### Developer Experience

- [ ] **Enhanced logging**
  - [ ] Add structured logging option
  - [ ] Debug mode with request/response logging
  - [ ] Integration with popular logging libraries
- [ ] **CLI tool** (optional)
  - [ ] Upload/download from command line
  - [ ] List and delete operations
  - [ ] Configuration file support
- [ ] **Runtime validation (Zod v4) evaluation**
  - [ ] Add Zod as a dev/runtime dependency and version-lock to v4.x
  - [ ] Implement Zod schemas for `StoredObject`, `ListResponse`, and `DownloadMetadata`
  - [ ] Add `validateResponses?: boolean` and `validateInputs?: boolean` to `ClientConfig`
  - [ ] Add unit tests for schema validation (success and failure cases)
  - [ ] Measure performance impact in integration tests and make validation opt-in for high-throughput use cases

## Phase 4: Testing & Quality 🧪 (Partially Complete)

### Unit Tests

- [ ] **Core modules**
  - [ ] Transport layer (with undici MockAgent)
  - [ ] Retry logic and backoff calculation
  - [ ] Error creation and mapping
  - [ ] Client configuration validation
- [ ] **API operations**
  - [ ] Upload (all input types)
  - [ ] Download (with and without range)
  - [ ] List and pagination
  - [ ] Delete operations
- [ ] **Edge cases**
  - [ ] Network errors and recovery
  - [ ] Timeout handling
  - [ ] Abort signal propagation
  - [ ] Large file streaming

### Integration Tests

- [ ] **Live API testing**
  - [ ] Set up test fixture with MinIO/JustStorage
  - [ ] End-to-end upload/download cycle
  - [ ] Multipart upload with large files
  - [ ] Concurrent operations
  - [ ] Error scenarios (auth, not found, etc.)
- [ ] **Performance tests**
  - [ ] Throughput benchmarks
  - [ ] Memory usage profiling
  - [ ] Connection pool efficiency

### Test Coverage

- [ ] Achieve 80%+ line coverage
- [ ] 80%+ branch coverage
- [ ] 80%+ function coverage
- [ ] Add coverage reporting to CI

## Phase 5: Documentation 📚 (Partially Complete)

### Code Documentation

- [x] README with quick start
- [ ] **JSDoc for all public APIs**
  - [ ] Add comprehensive JSDoc comments
  - [ ] Include @example tags
  - [ ] Document error conditions
- [ ] **Generate TypeDoc**
  - [ ] Set up TypeDoc configuration
  - [ ] Generate and publish to GitHub Pages
  - [ ] Link from README

### Guides

- [ ] **Getting Started Guide**
  - [ ] Installation and setup
  - [ ] Authentication methods
  - [ ] First upload/download
- [ ] **Advanced Usage**
  - [ ] Streaming large files
  - [ ] Multipart uploads
  - [ ] Error handling patterns
  - [ ] Retry strategies
- [ ] **Migration Guide**
  - [ ] From Go SDK
  - [ ] From Python SDK
  - [ ] From raw HTTP API
- [ ] **API Reference**
  - [ ] Complete method reference
  - [ ] Parameter documentation
  - [ ] Return type examples

### Examples

- [x] Basic usage (upload, download, list, delete)
- [x] Streaming operations
- [x] Error handling
- [ ] **Additional examples**
  - [ ] Multipart upload
  - [ ] Progress tracking
  - [ ] Concurrent operations
  - [ ] Custom retry logic
  - [ ] Integration with Express/Fastify

## Phase 6: CI/CD & Publishing 🚀 (Planned)

### GitHub Actions

- [ ] **CI Workflow**
  - [ ] Run tests on Node 22, 24, 25
  - [ ] Run linting and type checking
  - [ ] Generate coverage reports
  - [ ] Upload to Codecov
- [ ] **Release Workflow**
  - [ ] Semantic versioning with changesets
  - [ ] Automated npm publish on tag
  - [ ] Generate release notes
  - [ ] Update changelog
- [ ] **Provenance Attestations**
  - [ ] Configure npm Trusted Publishing
  - [ ] Enable provenance in workflow
  - [ ] Document verification process

### Package Publishing

- [ ] **Pre-release checklist**
  - [ ] Verify all tests pass
  - [ ] Check bundle size
  - [ ] Validate exports (ESM/CJS)
  - [ ] Test installation in fresh project
- [ ] **Initial publish to npm**
  - [ ] Reserve @just-storage/node-sdk name
  - [ ] Publish v1.0.0
  - [ ] Verify provenance attestation
- [ ] **Post-publish**
  - [ ] Create GitHub release
  - [ ] Announce on relevant channels
  - [ ] Update documentation site

## Phase 7: Ecosystem Integration 🌐 (Future)

### Framework Support

- [ ] **Express middleware**
  - [ ] Upload handling
  - [ ] Error transformation
- [ ] **Fastify plugin**
  - [ ] Decorator for client instance
  - [ ] Route helpers
- [ ] **Next.js helpers**
  - [ ] Server action utilities
  - [ ] API route handlers

### Monitoring & Observability

- [ ] **OpenTelemetry integration**
  - [ ] Trace request lifecycle
  - [ ] Export metrics
- [ ] **Metrics export**
  - [ ] Request count, latency
  - [ ] Error rates
  - [ ] Upload/download throughput

## Priority Legend

- ✅ Completed
- 🔄 In Progress
- 📋 Planned
- 🔴 Blocked
- 🟡 Nice to Have

## Current Sprint Focus

1. Complete multipart upload implementation
2. Add comprehensive unit tests
3. Set up integration test infrastructure
4. Complete JSDoc documentation
5. Configure GitHub Actions CI

## Next Milestone: v1.0.0

**Target:** 2 weeks

### Must Have

- [x] Core client implementation
- [ ] Multipart upload support
- [ ] 80%+ test coverage
- [ ] Complete API documentation
- [ ] CI/CD pipeline

### Should Have

- [ ] Integration tests with live API
- [ ] Performance benchmarks
- [ ] Migration guides
- [ ] TypeDoc generation

### Nice to Have

- [ ] Progress tracking
- [ ] CLI tool
- [ ] Framework integrations
