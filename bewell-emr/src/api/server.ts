import Fastify from 'fastify'
import cors from '@fastify/cors'

const fastify = Fastify({
  logger: true
})

// Register CORS
fastify.register(cors, {
  origin: true,
  credentials: true
})

// Health check endpoint
fastify.get('/api/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() }
})

// Patients endpoints
fastify.get('/api/patients', async () => {
  // TODO: Implement database query
  return { patients: [] }
})

fastify.get('/api/patients/:id', async (request) => {
  const { id } = request.params as { id: string }
  // TODO: Implement database query
  return { patient: { id } }
})

// Start server
const start = async () => {
  try {
    await fastify.listen({ port: 3001, host: '0.0.0.0' })
    console.log('EMR API Server running on port 3001')
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()