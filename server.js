const express = require('express');
const axios = require('axios');
const Tesseract = require('tesseract.js');
const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const TELEGRAM_TOKEN = "8855957532:AAEysqS9e7ELXxuRTx5WcPWqUsRMn_XKQ8k";
const MY_USER_ID = "8901277428";

app.get('/', (req, res) => {
  res.send('🚀 In-House OCR Bot Engine is Live!');
});

app.post('/webhook', async (req, res) => {
  res.send('OK'); // Telegram ko turant reply
  
  try {
    const update = req.body;
    if (!update) return;

    // Test message validation
    if (update.message && update.message.text) {
      if (update.message.text.toLowerCase() === 'test') {
        await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
          chat_id: MY_USER_ID,
          text: "🤖 Connection Perfect! Send a photo in channel now."
        });
        return;
      }
    }

    const messageData = update.channel_post || update.message;

    if (messageData && messageData.photo) {
      const photoArray = messageData.photo;
      const fileId = photoArray[photoArray.length - 1].file_id; 

      // 1. Telegram se image path nikalna
      const fileRes = await axios.get(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/getFile?file_id=${fileId}`);
      if (!fileRes.data.ok) return;
      
      const filePath = fileRes.data.result.file_path;
      const imageUrl = `https://api.telegram.org/file/bot${TELEGRAM_TOKEN}/${filePath}`;

      console.log("📸 Image mili, locally scan shuru ho raha hai...");

      // 2. Direct Internal OCR Scan (No Third-Party API Key needed)
      Tesseract.recognize(
        imageUrl,
        'eng',
        { logger: m => console.log(m.status) } // Render logs mein status dikhega
      ).then(async ({ data: { text } }) => {
        console.log("📝 Scanned Text: ", text);
        
        // 3. Indian Numbers Match Karna (10 se 12 digit)
        const matches = text.match(/\b\d{10,12}\b/g);
        
        if (matches && matches.length > 0) {
          const uniqueNumbers = [...new Set(matches)];
          
          for (let num of uniqueNumbers) {
            if (num.length === 12 && num.startsWith('91')) {
              num = num.substring(2); // 91 hataya
            }
            if (num.length === 10) {
              // 4. Telegram par 10-digit number bhej do
              await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
                chat_id: MY_USER_ID,
                text: `${num}`
              });
              console.log(`✅ Number Sent: ${num}`);
            }
          }
        }
      }).catch(async (ocrError) => {
        console.error("OCR Error: ", ocrError);
      });
    }
  } catch (globalError) {
    // Silent catch
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Server is running perfectly...');
});
