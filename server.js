const express = require('express');
const axios = require('axios');
const app = express();

// Dono tarike ke data parsing ko support karne ke liye (Veredi 100% Fix)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const TELEGRAM_TOKEN = "8855957532:AAEysqS9e7ELXxuRTx5WcPWqUsRMn_XKQ8k";
const MY_USER_ID = "8901277428";
const OCR_SPACE_KEY = "K81283532288957";

app.get('/', (req, res) => {
  res.send('🚀 Bot Engine is Live and Running!');
});

app.post('/webhook', async (req, res) => {
  res.send('OK'); // Telegram ko turant reply taaki system busy na ho
  
  try {
    const update = req.body;
    if (!update) return;

    // Normal Text Message Check (Testing ke liye)
    const normalMessage = update.message;
    if (normalMessage && normalMessage.text) {
      const receivedText = normalMessage.text;
      // Agar aap bot ko kuch bhi text bhejenge, toh yeh turant reply dega confirmation ke liye
      await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        chat_id: MY_USER_ID,
        text: `🤖 Bot Received Text: "${receivedText}". Engine is working perfectly!`
      });
    }

    // Photo Message Check (Channel Post ya Message)
    const messageData = update.channel_post || update.message;

    if (messageData && messageData.photo) {
      const photoArray = messageData.photo;
      const fileId = photoArray[photoArray.length - 1].file_id; 

      // 1. Telegram se File Path lena
      const fileRes = await axios.get(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getFile?file_id=${fileId}`);
      if (!fileRes.data.ok) return;
      
      const filePath = fileRes.data.result.file_path;
      const imageUrl = `https://api.telegram.org/file/bot${TELEGRAM_TOKEN}/${filePath}`;

      // 2. OCR.space API Call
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
                // 4. Telegram par bhej do
                await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
                  chat_id: MY_USER_ID,
                  text: `✅ Found Number: ${num}`
                });
              }
            }
          } else {
            // Agar koi number nahi mila text mein
            await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
              chat_id: MY_USER_ID,
              text: `ℹ️ Photo scan ho gayi, par koi 10-digit number nahi mila.`
            });
          }
        }
      } catch (ocrError) {
        await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
          chat_id: MY_USER_ID,
          text: `⚠️ OCR API Error: ${ocrError.message}`
        });
      }
    }
  } catch (globalError) {
    // Silent catch
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Server is running perfectly...');
});
