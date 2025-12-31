exports.handler = async (event) => {
  try {
    console.log('Testing pdf-parse import...');
    const pdfParse = require('pdf-parse');
    
    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'pdf-parse loaded successfully',
        version: pdfParse.version || 'unknown'
      })
    };
  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error.message,
        stack: error.stack
      })
    };
  }
};