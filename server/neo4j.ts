import neo4j, { Driver, Session } from 'neo4j-driver';

// Neo4j connection driver
let driver: Driver | null = null;

// Initialize Neo4j driver
export function initNeo4j() {
  try {
    // For development, we can use a local Neo4j instance or Neo4j AuraDB
    const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
    const username = process.env.NEO4J_USER || 'neo4j';
    const password = process.env.NEO4J_PASSWORD || 'password';

    driver = neo4j.driver(uri, neo4j.auth.basic(username, password));
    
    console.log('Neo4j driver initialized successfully');
    return driver;
  } catch (error) {
    console.error('Failed to initialize Neo4j driver:', error);
    throw error;
  }
}

// Get Neo4j session
export function getSession(): Session {
  if (!driver) {
    throw new Error('Neo4j driver not initialized. Call initNeo4j() first.');
  }
  return driver.session();
}

// Close Neo4j driver
export async function closeNeo4j() {
  if (driver) {
    await driver.close();
    console.log('Neo4j driver closed');
  }
}

// Health check for Neo4j connection
export async function checkNeo4jHealth(): Promise<boolean> {
  const session = getSession();
  try {
    const result = await session.run('RETURN 1 as health');
    return result.records.length > 0;
  } catch (error) {
    console.error('Neo4j health check failed:', error);
    return false;
  } finally {
    await session.close();
  }
}

// Export the driver for direct access if needed
export { driver };