# Examples

## Table of Contents

- [Basic Usage](#basic-usage)
- [Browser Example](#browser-example)
- [Node.js Example](#nodejs-example)
- [React Native Example](#react-native-example)
- [Electron Example](#electron-example)
- [Advanced Queries](#advanced-queries)
- [Data Modeling](#data-modeling)
- [Hooks and Middleware](#hooks-and-middleware)
- [Import/Export](#importexport)

## Basic Usage

### Simple Setup

```javascript
import { UnifiedDB } from 'unified-db-layer'

// Minimal configuration
const db = new UnifiedDB({
  models: {
    User: {
      fields: {
        id: { type: 'string', primaryKey: true },
        name: { type: 'string', required: true },
        email: { type: 'string' }
      }
    }
  }
})

await db.init()

// Create a user
const user = await db.user.create({
  name: 'John Doe',
  email: 'john@example.com'
})

console.log('Created user:', user)
```

### CRUD Operations

```javascript
// Create
const newUser = await db.user.create({
  name: 'Alice Smith',
  email: 'alice@example.com'
})

// Read
const user = await db.user.findUnique({ id: newUser.id })
const allUsers = await db.user.findMany()

// Update
const updatedUser = await db.user.update(
  { id: user.id },
  { name: 'Alice Johnson' }
)

// Delete
await db.user.delete({ id: user.id })
```

## Browser Example

### HTML Setup

```html
<!DOCTYPE html>
<html>
<head>
  <title>Unified DB Browser Example</title>
</head>
<body>
  <div id="app">
    <h1>Todo App</h1>
    <form id="todoForm">
      <input type="text" id="todoInput" placeholder="Add a todo..." required>
      <button type="submit">Add</button>
    </form>
    <ul id="todoList"></ul>
  </div>

  <script type="module">
    import { UnifiedDB } from './node_modules/unified-db-layer/dist/index.esm.js'

    const db = new UnifiedDB({
      models: {
        Todo: {
          fields: {
            id: { type: 'string', primaryKey: true },
            text: { type: 'string', required: true },
            completed: { type: 'boolean', default: false },
            createdAt: { type: 'date', default: 'now' }
          }
        }
      }
    })

    await db.init()

    // Load existing todos
    async function loadTodos() {
      const todos = await db.todo.findMany({
        orderBy: { createdAt: 'desc' }
      })
      
      const todoList = document.getElementById('todoList')
      todoList.innerHTML = ''
      
      todos.forEach(todo => {
        const li = document.createElement('li')
        li.innerHTML = `
          <span style="${todo.completed ? 'text-decoration: line-through' : ''}">${todo.text}</span>
          <button onclick="toggleTodo('${todo.id}')">${todo.completed ? 'Undo' : 'Complete'}</button>
          <button onclick="deleteTodo('${todo.id}')">Delete</button>
        `
        todoList.appendChild(li)
      })
    }

    // Add todo
    document.getElementById('todoForm').addEventListener('submit', async (e) => {
      e.preventDefault()
      const input = document.getElementById('todoInput')
      
      await db.todo.create({
        text: input.value
      })
      
      input.value = ''
      loadTodos()
    })

    // Toggle todo completion
    window.toggleTodo = async (id) => {
      const todo = await db.todo.findUnique({ id })
      await db.todo.update({ id }, { completed: !todo.completed })
      loadTodos()
    }

    // Delete todo
    window.deleteTodo = async (id) => {
      await db.todo.delete({ id })
      loadTodos()
    }

    // Initial load
    loadTodos()
  </script>
</body>
</html>
```

## Node.js Example

### Express.js API Server

```javascript
// server.js
import express from 'express'
import { UnifiedDB } from 'unified-db-layer'

const app = express()
app.use(express.json())

// Initialize database
const db = new UnifiedDB({
  models: {
    User: {
      fields: {
        id: { type: 'string', primaryKey: true },
        username: { type: 'string', required: true },
        email: { type: 'string', required: true },
        password: { type: 'string', required: true },
        createdAt: { type: 'date', default: 'now' }
      }
    },
    Post: {
      fields: {
        id: { type: 'string', primaryKey: true },
        title: { type: 'string', required: true },
        content: { type: 'string', required: true },
        authorId: { type: 'string', required: true },
        published: { type: 'boolean', default: false },
        createdAt: { type: 'date', default: 'now' }
      }
    }
  }
})

await db.init()

// User routes
app.post('/api/users', async (req, res) => {
  try {
    const user = await db.user.create(req.body)
    res.json(user)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

app.get('/api/users', async (req, res) => {
  try {
    const users = await db.user.findMany()
    res.json(users)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.get('/api/users/:id', async (req, res) => {
  try {
    const user = await db.user.findUnique({ id: req.params.id })
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }
    res.json(user)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Post routes
app.post('/api/posts', async (req, res) => {
  try {
    const post = await db.post.create(req.body)
    res.json(post)
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

app.get('/api/posts', async (req, res) => {
  try {
    const { published, authorId } = req.query
    const where = {}
    
    if (published !== undefined) {
      where.published = published === 'true'
    }
    if (authorId) {
      where.authorId = authorId
    }

    const posts = await db.post.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    })
    
    res.json(posts)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000')
})
```

## React Native Example

```javascript
// App.js
import React, { useState, useEffect } from 'react'
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from 'react-native'
import { UnifiedDB } from 'unified-db-layer'

const db = new UnifiedDB({
  models: {
    Note: {
      fields: {
        id: { type: 'string', primaryKey: true },
        title: { type: 'string', required: true },
        content: { type: 'string', required: true },
        createdAt: { type: 'date', default: 'now' }
      }
    }
  }
})

export default function App() {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    initializeDB()
  }, [])

  const initializeDB = async () => {
    try {
      await db.init()
      setIsInitialized(true)
      loadNotes()
    } catch (error) {
      console.error('Failed to initialize database:', error)
    }
  }

  const loadNotes = async () => {
    try {
      const allNotes = await db.note.findMany({
        orderBy: { createdAt: 'desc' }
      })
      setNotes(allNotes)
    } catch (error) {
      console.error('Failed to load notes:', error)
    }
  }

  const addNote = async () => {
    if (!title.trim() || !content.trim()) return

    try {
      await db.note.create({
        title: title.trim(),
        content: content.trim()
      })
      
      setTitle('')
      setContent('')
      loadNotes()
    } catch (error) {
      console.error('Failed to add note:', error)
    }
  }

  const deleteNote = async (id) => {
    try {
      await db.note.delete({ id })
      loadNotes()
    } catch (error) {
      console.error('Failed to delete note:', error)
    }
  }

  if (!isInitialized) {
    return (
      <View style={styles.container}>
        <Text>Initializing database...</Text>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Notes</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Note title"
        value={title}
        onChangeText={setTitle}
      />
      
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Note content"
        value={content}
        onChangeText={setContent}
        multiline
      />
      
      <TouchableOpacity style={styles.button} onPress={addNote}>
        <Text style={styles.buttonText}>Add Note</Text>
      </TouchableOpacity>

      <FlatList
        data={notes}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.noteItem}>
            <Text style={styles.noteTitle}>{item.title}</Text>
            <Text style={styles.noteContent}>{item.content}</Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => deleteNote(item.id)}
            >
              <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff'
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    marginBottom: 10,
    borderRadius: 5
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top'
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 5,
    marginBottom: 20
  },
  buttonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold'
  },
  noteItem: {
    borderWidth: 1,
    borderColor: '#eee',
    padding: 15,
    marginBottom: 10,
    borderRadius: 5
  },
  noteTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5
  },
  noteContent: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    padding: 8,
    borderRadius: 3,
    alignSelf: 'flex-start'
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 12
  }
})
```

## Electron Example

```javascript
// main.js (Electron main process)
const { app, BrowserWindow } = require('electron')
const path = require('path')

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  })

  mainWindow.loadFile('index.html')
}

app.whenReady().then(createWindow)
```

```html
<!-- index.html -->
<!DOCTYPE html>
<html>
<head>
  <title>Electron UnifiedDB Example</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .container { max-width: 800px; margin: 0 auto; }
    input, textarea { width: 100%; padding: 8px; margin: 5px 0; }
    button { padding: 10px 20px; margin: 5px; }
    .contact { border: 1px solid #ddd; padding: 10px; margin: 10px 0; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Contact Manager</h1>
    
    <form id="contactForm">
      <input type="text" id="name" placeholder="Name" required>
      <input type="email" id="email" placeholder="Email" required>
      <input type="tel" id="phone" placeholder="Phone">
      <textarea id="notes" placeholder="Notes"></textarea>
      <button type="submit">Add Contact</button>
    </form>

    <div id="contacts"></div>
  </div>

  <script>
    const { UnifiedDB } = require('unified-db-layer')

    const db = new UnifiedDB({
      models: {
        Contact: {
          fields: {
            id: { type: 'string', primaryKey: true },
            name: { type: 'string', required: true },
            email: { type: 'string', required: true },
            phone: { type: 'string' },
            notes: { type: 'string' },
            createdAt: { type: 'date', default: 'now' }
          }
        }
      }
    })

    let isInitialized = false

    async function init() {
      await db.init()
      isInitialized = true
      loadContacts()
    }

    async function loadContacts() {
      if (!isInitialized) return

      const contacts = await db.contact.findMany({
        orderBy: { name: 'asc' }
      })

      const container = document.getElementById('contacts')
      container.innerHTML = contacts.map(contact => `
        <div class="contact">
          <h3>${contact.name}</h3>
          <p>Email: ${contact.email}</p>
          ${contact.phone ? `<p>Phone: ${contact.phone}</p>` : ''}
          ${contact.notes ? `<p>Notes: ${contact.notes}</p>` : ''}
          <button onclick="deleteContact('${contact.id}')">Delete</button>
        </div>
      `).join('')
    }

    document.getElementById('contactForm').addEventListener('submit', async (e) => {
      e.preventDefault()
      
      const formData = new FormData(e.target)
      await db.contact.create({
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        notes: document.getElementById('notes').value
      })

      e.target.reset()
      loadContacts()
    })

    window.deleteContact = async (id) => {
      await db.contact.delete({ id })
      loadContacts()
    }

    init()
  </script>
</body>
</html>
```

## Advanced Queries

### Complex Filtering

```javascript
// Multiple conditions
const users = await db.user.findMany({
  where: {
    age: { gte: 18, lte: 65 },
    email: { contains: '@company.com' },
    active: true
  }
})

// Using query builder
const activeUsers = await new QueryBuilder('User', db)
  .where('active', true)
  .where('lastLogin', '>', new Date('2023-01-01'))
  .where('role', 'in', ['admin', 'moderator'])
  .orderBy('lastLogin', 'desc')
  .limit(50)
  .findMany()
```

### Pagination

```javascript
const pageSize = 10
const page = 2

const users = await db.user.findMany({
  skip: (page - 1) * pageSize,
  take: pageSize,
  orderBy: { createdAt: 'desc' }
})

const totalUsers = await db.user.count()
const totalPages = Math.ceil(totalUsers / pageSize)
```

### Search Functionality

```javascript
async function searchUsers(searchTerm) {
  return await db.user.findMany({
    where: {
      OR: [
        { name: { contains: searchTerm } },
        { email: { contains: searchTerm } },
        { username: { contains: searchTerm } }
      ]
    }
  })
}

// Usage
const results = await searchUsers('john')
```

## Data Modeling

### Blog System

```javascript
const blogConfig = {
  models: {
    User: {
      fields: {
        id: { type: 'string', primaryKey: true },
        username: { type: 'string', required: true },
        email: { type: 'string', required: true },
        bio: { type: 'string' },
        avatar: { type: 'string' },
        createdAt: { type: 'date', default: 'now' }
      }
    },
    Post: {
      fields: {
        id: { type: 'string', primaryKey: true },
        title: { type: 'string', required: true },
        slug: { type: 'string', required: true },
        content: { type: 'string', required: true },
        excerpt: { type: 'string' },
        authorId: { type: 'string', required: true },
        published: { type: 'boolean', default: false },
        publishedAt: { type: 'date' },
        tags: { type: 'array', default: [] },
        createdAt: { type: 'date', default: 'now' },
        updatedAt: { type: 'date', default: 'now' }
      }
    },
    Comment: {
      fields: {
        id: { type: 'string', primaryKey: true },
        content: { type: 'string', required: true },
        postId: { type: 'string', required: true },
        authorId: { type: 'string', required: true },
        parentId: { type: 'string' }, // For nested comments
        approved: { type: 'boolean', default: false },
        createdAt: { type: 'date', default: 'now' }
      }
    }
  },
  settings: {
    autoId: true,
    timestamps: true,
    validation: true
  }
}

const db = new UnifiedDB(blogConfig)
```

### E-commerce System

```javascript
const ecommerceConfig = {
  models: {
    Product: {
      fields: {
        id: { type: 'string', primaryKey: true },
        name: { type: 'string', required: true },
        description: { type: 'string' },
        price: { type: 'number', required: true },
        sku: { type: 'string', required: true },
        category: { type: 'string', required: true },
        images: { type: 'array', default: [] },
        inStock: { type: 'boolean', default: true },
        stockQuantity: { type: 'number', default: 0 },
        createdAt: { type: 'date', default: 'now' }
      }
    },
    Order: {
      fields: {
        id: { type: 'string', primaryKey: true },
        customerId: { type: 'string', required: true },
        items: { type: 'array', required: true },
        total: { type: 'number', required: true },
        status: { type: 'string', default: 'pending' },
        shippingAddress: { type: 'object', required: true },
        createdAt: { type: 'date', default: 'now' }
      }
    },
    Customer: {
      fields: {
        id: { type: 'string', primaryKey: true },
        email: { type: 'string', required: true },
        firstName: { type: 'string', required: true },
        lastName: { type: 'string', required: true },
        addresses: { type: 'array', default: [] },
        createdAt: { type: 'date', default: 'now' }
      }
    }
  }
}
```

## Hooks and Middleware

### Audit Trail

```javascript
// Add audit trail to all operations
db.addHook('beforeCreate', (modelName, data) => {
  data.createdBy = getCurrentUserId()
  data.createdAt = new Date().toISOString()
  return data
})

db.addHook('beforeUpdate', (modelName, data) => {
  data.updatedBy = getCurrentUserId()
  data.updatedAt = new Date().toISOString()
  return data
})

db.addHook('afterDelete', (modelName, data) => {
  // Log deletion
  console.log(`Deleted ${modelName}:`, data.id)
})
```

### Data Validation

```javascript
db.addHook('beforeCreate', (modelName, data) => {
  if (modelName === 'User') {
    // Validate email format
    if (data.email && !isValidEmail(data.email)) {
      throw new Error('Invalid email format')
    }
    
    // Hash password
    if (data.password) {
      data.password = hashPassword(data.password)
    }
  }
  
  return data
})

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}
```

### Caching

```javascript
const cache = new Map()

db.addHook('afterCreate', (modelName, data) => {
  // Invalidate cache
  cache.delete(`${modelName}:all`)
})

db.addHook('afterUpdate', (modelName, data) => {
  cache.delete(`${modelName}:${data.id}`)
  cache.delete(`${modelName}:all`)
})

// Custom find with caching
async function findWithCache(modelName, id) {
  const cacheKey = `${modelName}:${id}`
  
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey)
  }
  
  const result = await db.findUnique(modelName, { id })
  cache.set(cacheKey, result)
  
  return result
}
```

## Import/Export

### Backup and Restore

```javascript
// Create backup
async function createBackup() {
  const backup = await db.export()
  
  // Save to file (Node.js)
  const fs = require('fs')
  fs.writeFileSync(
    `backup-${new Date().toISOString().split('T')[0]}.json`,
    JSON.stringify(backup, null, 2)
  )
  
  return backup
}

// Restore from backup
async function restoreBackup(backupData) {
  await db.import(backupData, {
    clearFirst: true,
    validateConfig: true
  })
}
```

### Data Migration

```javascript
// Migrate data between versions
async function migrateData() {
  const currentData = await db.export()
  
  // Transform data structure
  if (currentData.metadata.version === '1.0.0') {
    // Migrate users: add new field
    Object.values(currentData.collections.User || {}).forEach(user => {
      user.status = user.active ? 'active' : 'inactive'
      delete user.active
    })
    
    currentData.metadata.version = '2.0.0'
  }
  
  // Import transformed data
  await db.import(currentData, { clearFirst: true })
}
```

### Selective Export/Import

```javascript
// Export specific models
async function exportUsers() {
  const users = await db.user.findMany()
  return {
    model: 'User',
    data: users,
    exportedAt: new Date().toISOString()
  }
}

// Import users from another system
async function importUsers(userData) {
  for (const user of userData.data) {
    try {
      await db.user.create(user)
    } catch (error) {
      console.warn(`Failed to import user ${user.id}:`, error.message)
    }
  }
}
```

These examples demonstrate the flexibility and power of the unified-db-layer across different platforms and use cases. The consistent API makes it easy to build applications that work seamlessly across web, mobile, and desktop environments.