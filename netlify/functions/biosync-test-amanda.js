exports.handler = async (event, context) => {
  try {
    console.log("Test Amanda PDF fetch");
    
    // Hardcode Amanda's PDF URL
    const url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/ammbera@yahoo.com/1b19c0d1-785c-4c84-b92a-355f75fdddb3/1756845750506_Lab_work.pdf';
    
    console.log("Fetching:", url);
    
    const response = await fetch(url);
    
    console.log("Response status:", response.status);
    
    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer();
      console.log("PDF size:", arrayBuffer.byteLength);
      
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: true,
          url: url,
          status: response.status,
          size: arrayBuffer.byteLength,
          message: "PDF fetched successfully!"
        })
      };
    } else {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          success: false,
          url: url,
          status: response.status,
          message: "Failed to fetch PDF"
        })
      };
    }
  } catch (error) {
    console.error("Error:", error);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        success: false,
        error: error.message,
        stack: error.stack
      })
    };
  }
};