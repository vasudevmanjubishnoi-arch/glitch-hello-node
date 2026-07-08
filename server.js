const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json());

const TELEGRAM_TOKEN = "8855957532:AAEysqS9e7ELXxuRTx5WcPWqUsRMn_XKQ8k";
const MY_USER_ID = "8901277428";
const OCR_SPACE_KEY = "K81283532288957";

app.get('/', (req, res) => {
  res.send('🚀 Bot Engine is Live on Glitch!');
});

app.post('/webhook', async (req, res) => {
  try {
    const update = req.body;
    const messageData = update.channel_post || update.message;

    if (messageData && messageData.photo) {
      const photoArray = messageData.photo;
      const fileId = photoArray[photoArray.length - 1].file_id; // Best quality photo

      // 1. Get File Path from Telegram
      const fileRes = await axios.get(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getFile?file_id=${fileId}`);
      const filePath = fileRes.data.result.file_path;
      const imageUrl = `https://api.telegram.org/file/bot${TELEGRAM_TOKEN}/${filePath}`;

      // 2. Send Image to OCR.space
      const ocrRes = await axios.post('https://api.ocr.space/parse/image', new URLSearchParams({
        apikey: OCR_SPACE_KEY,
        url: imageUrl,
        language: 'eng',
        scale: 'true',
        OCREngine: '2'
      }));

      if (ocrRes.data && ocrRes.data.ParsedResults && ocrRes.data.ParsedResults[0]) {
        const extractedText = ocrRes.data.ParsedResults[0].ParsedText;
        
        // 3. Match 10 to 12 digit Indian numbers
        const matches = extractedText.match(/\b\d{10,12}\b/g);
        
        if (matches && matches.length > 0) {
          const uniqueNumbers = [...new Set(matches)]; // Remove duplicates
          
          for (let num of uniqueNumbers) {
            if (num.length === 12 && num.startsWith('91')) {
              num = num.substring(2); // 91 hataya
            }
            if (num.length === 10) {
              // 4. Send to Telegram
              await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
                chat_id: MY_USER_ID,
                text: num
              });
            }
          }
        }
      }
    }
  } catch (error) {
    // Fail silently
  }
  res.send('OK');
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Server is running...');
});
