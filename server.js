const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

const TELEGRAM_TOKEN = "8855957532:AAEysqS9e7ELXxuRTx5WcPWqUsRMn_XKQ8k";
const MY_USER_ID = "8901277428";
const OCR_SPACE_KEY = "K81283532288957";

app.get('/', (req, res) => {
  res.send('🚀 Bot Engine is Live and Running!');
});

app.post('/webhook', async (req, res) => {
  res.send('OK'); // Telegram ko turant reply do taaki loop na bane
  
  try {
    const update = req.body;
    // Channel post ya normal message dono ko check karega
    const messageData = update.channel_post || update.message;

    if (messageData && messageData.photo) {
      const photoArray = messageData.photo;
      const fileId = photoArray[photoArray.length - 1].file_id; 

      // 1. Telegram se File Path lena
      const fileRes = await axios.get(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getFile?file_id=${fileId}`);
      if (!fileRes.data.ok) return;
      
      const filePath = fileRes.data.result.file_path;
      const imageUrl = `https://api.telegram.org/file/bot${TELEGRAM_TOKEN}/${filePath}`;

      // 2. OCR.space API Call (With Timeout and Error Handling)
      try {
        const ocrRes = await axios.post('https://api.ocr.space/parse/image', new URLSearchParams({
          apikey: OCR_SPACE_KEY,
          url: imageUrl,
          language: 'eng',
          scale: 'true',
          OCREngine: '2'
        }), { timeout: 15000 });

        if (ocrRes.data && ocrRes.data.ParsedResults && ocrRes.data.ParsedResults[0]) {
          const extractedText = ocrRes.data.ParsedResults[0].ParsedText;
          
          // 3. Indian Numbers Match Karna (10 se 12 digit)
          const matches = extractedText.match(/\b\d{10,12}\b/g);
          
          if (matches && matches.length > 0) {
            const uniqueNumbers = [...new Set(matches)];
            
            for (let num of uniqueNumbers) {
              if (num.length === 12 && num.startsWith('91')) {
                num = num.substring(2); // 91 hataya
              }
              if (num.length === 10) {
                // 4. Telegram par bhej bhej do
                await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
                  chat_id: MY_USER_ID,
                  text: `✅ Found Number: ${num}`
                });
              }
            }
          }
        }
      } catch (ocrError) {
        // Agar OCR fail ho toh aapko error message mil jaye pata karne ke liye
        await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
          chat_id: MY_USER_ID,
          text: `⚠️ OCR API Error: ${ocrError.message}. Check if your free API key limit is over.`
        });
      }
    }
  } catch (globalError) {
    // Silent catch for unexpected errors
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Server is running perfectly...');
});
