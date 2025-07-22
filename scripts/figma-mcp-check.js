#!/usr/bin/env node

/**
 * Figma MCP Server Health Check Script
 * Checks if the Figma Dev Mode MCP server is running
 */

const http = require('http');

const MCP_SERVER_URL = 'http://127.0.0.1:3845';
const HEALTH_CHECK_ENDPOINT = '/health';

function checkMCPServer() {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: '127.0.0.1',
      port: 3845,
      path: '/health',
      method: 'GET',
      timeout: 5000
    };

    const req = http.request(options, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve({ status: 'healthy', data });
        } else {
          reject(new Error(`Server returned status ${res.statusCode}`));
        }
      });
    });

    req.on('error', (error) => {
      reject(error);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });

    req.end();
  });
}

async function main() {
  console.log('🔍 Checking Figma MCP server status...');
  
  try {
    const result = await checkMCPServer();
    console.log('✅ Figma MCP server is running and healthy');
    console.log(`📍 Server URL: ${MCP_SERVER_URL}`);
    console.log(`📊 Status: ${result.status}`);
    process.exit(0);
  } catch (error) {
    console.log('❌ Figma MCP server is not available');
    console.log(`📍 Expected URL: ${MCP_SERVER_URL}`);
    console.log(`💡 Error: ${error.message}`);
    console.log('');
    console.log('🚀 To start the Figma MCP server:');
    console.log('   1. Open Figma Dev Mode');
    console.log('   2. Enable MCP integration');
    console.log('   3. Start the server on port 3845');
    console.log('');
    process.exit(1);
  }
}

main();