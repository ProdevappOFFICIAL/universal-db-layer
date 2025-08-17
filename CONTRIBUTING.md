# Contributing to Unified DB Layer

Thank you for your interest in contributing to Unified DB Layer! We welcome contributions from the community and are grateful for any help you can provide.

## 🚀 Getting Started

### Prerequisites

- Node.js >= 14.0.0
- npm >= 6.0.0
- Git

### Development Setup

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/yourusername/unified-db-layer.git
   cd unified-db-layer
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Create a branch** for your feature or fix:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

## 🛠️ Development Workflow

### Available Scripts

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Build the package
npm run build

# Build in watch mode
npm run build:watch

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix

# Run development example
npm run dev
```

### Project Structure

```
unified-db-layer/
├── src/
│   ├── core/           # Core database functionality
│   ├── storage/        # Storage backend implementations
│   ├── utils/          # Utility functions
│   └── index.js        # Main entry point
├── src/__tests__/      # Test files
├── docs/               # Documentation
├── dist/               # Built files (generated)
└── examples/           # Usage examples
```

## 📝 Making Changes

### Code Style

We use ESLint and Prettier to maintain consistent code style:

- **Indentation**: 2 spaces
- **Quotes**: Single quotes for strings
- **Semicolons**: Always use semicolons
- **Line endings**: LF (Unix-style)

### Commit Messages

We follow the [Conventional Commits](https://conventionalcommits.org/) specification:

```
type(scope): description

[optional body]

[optional footer]
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```
feat(storage): add encryption support for file system backend
fix(query): resolve issue with date filtering
docs(api): update QueryBuilder documentation
test(core): add tests for UnifiedDB initialization
```

## 🧪 Testing

### Writing Tests

- Place test files in `src/__tests__/`
- Use descriptive test names
- Follow the AAA pattern (Arrange, Act, Assert)
- Mock external dependencies when necessary

### Test Structure

```javascript
describe('FeatureName', () => {
  beforeEach(() => {
    // Setup code
  })

  test('should do something specific', () => {
    // Arrange
    const input = 'test data'
    
    // Act
    const result = functionUnderTest(input)
    
    // Assert
    expect(result).toBe('expected output')
  })
})
```

### Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- UnifiedDB.test.js

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode during development
npm run test:watch
```

## 📚 Documentation

### API Documentation

- Update `docs/API.md` for API changes
- Include parameter types and return values
- Provide code examples for new features

### Examples

- Add examples to `docs/examples.md`
- Create platform-specific examples when relevant
- Ensure examples are tested and working

### Code Comments

- Use JSDoc for function documentation
- Explain complex logic with inline comments
- Keep comments up-to-date with code changes

## 🐛 Bug Reports

When reporting bugs, please include:

1. **Clear description** of the issue
2. **Steps to reproduce** the problem
3. **Expected behavior** vs actual behavior
4. **Environment details** (OS, Node.js version, browser, etc.)
5. **Code sample** that demonstrates the issue
6. **Error messages** or stack traces

### Bug Report Template

```markdown
## Bug Description
A clear description of what the bug is.

## Steps to Reproduce
1. Initialize database with...
2. Call method...
3. Observe error...

## Expected Behavior
What you expected to happen.

## Actual Behavior
What actually happened.

## Environment
- OS: [e.g., Windows 10, macOS 12.0, Ubuntu 20.04]
- Node.js: [e.g., 16.14.0]
- Browser: [e.g., Chrome 98, Safari 15]
- Package version: [e.g., 1.2.3]

## Code Sample
```javascript
// Minimal code that reproduces the issue
```

## Additional Context
Any other relevant information.
```

## ✨ Feature Requests

We welcome feature requests! Please:

1. **Check existing issues** to avoid duplicates
2. **Describe the use case** and problem you're solving
3. **Propose a solution** if you have ideas
4. **Consider backwards compatibility**
5. **Be open to discussion** about implementation

### Feature Request Template

```markdown
## Feature Description
A clear description of the feature you'd like to see.

## Use Case
Describe the problem this feature would solve.

## Proposed Solution
How you think this feature should work.

## Alternatives Considered
Other solutions you've considered.

## Additional Context
Any other relevant information.
```

## 🔄 Pull Request Process

### Before Submitting

1. **Run tests**: Ensure all tests pass
2. **Run linting**: Fix any linting issues
3. **Update documentation**: Include relevant docs updates
4. **Add tests**: Cover new functionality with tests
5. **Check build**: Ensure the package builds successfully

### Pull Request Guidelines

1. **Create from feature branch**: Don't submit from `main`
2. **Clear title**: Use descriptive PR titles
3. **Detailed description**: Explain what and why
4. **Link issues**: Reference related issues
5. **Small focused changes**: Keep PRs manageable

### Pull Request Template

```markdown
## Description
Brief description of changes made.

## Type of Change
- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Related Issues
Fixes #123
Related to #456

## Testing
- [ ] Tests pass locally
- [ ] Added tests for new functionality
- [ ] Manual testing completed

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No breaking changes (or clearly documented)
```

## 🏗️ Architecture Guidelines

### Storage Backends

When adding new storage backends:

1. **Extend BaseStorage**: Implement all required methods
2. **Handle errors gracefully**: Provide meaningful error messages
3. **Add environment detection**: Update EnvironmentDetector if needed
4. **Include tests**: Test all CRUD operations
5. **Update factory**: Add to StorageFactory

### Core Features

When modifying core functionality:

1. **Maintain API compatibility**: Avoid breaking changes
2. **Update TypeScript definitions**: Keep types in sync
3. **Consider performance**: Profile changes if needed
4. **Test across platforms**: Ensure cross-platform compatibility

## 🎯 Areas for Contribution

We especially welcome contributions in these areas:

### High Priority
- **Bug fixes**: Any reported issues
- **Documentation improvements**: Clarity and completeness
- **Test coverage**: Increase test coverage
- **Performance optimizations**: Query and storage performance

### Medium Priority
- **New storage backends**: Additional platform support
- **Query features**: Advanced filtering and sorting
- **Developer experience**: Better error messages and debugging

### Future Features
- **Relationships**: Model relationships and joins
- **Migrations**: Schema migration system
- **Encryption**: Data encryption support
- **Synchronization**: Cloud sync capabilities

## 🤔 Questions?

If you have questions about contributing:

1. **Check the documentation**: Look through existing docs first
2. **Search issues**: Someone might have asked already
3. **Start a discussion**: Use GitHub Discussions for questions
4. **Join the community**: Connect with other contributors

## 📜 Code of Conduct

This project follows the [Contributor Covenant Code of Conduct](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). By participating, you agree to uphold this code.

## 🙏 Recognition

Contributors are recognized in:
- **README.md**: Major contributors listed
- **CHANGELOG.md**: Contributions noted in releases
- **GitHub**: Contributor graphs and statistics

Thank you for contributing to Unified DB Layer! 🎉