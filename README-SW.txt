BKS MARKET — MWONGOZO WA KUANZA (WINDOWS 10/11)

MUHIMU:
- Hii ni toleo la mwanzo la mfumo (MVP), si website iliyowekwa hewani.
- Hifadhi nenosiri jipya la Admin kwenye faili .env kwenye kompyuta yako. Usilitume WhatsApp wala hapa kwenye mazungumzo.
- Namba +255693384153 imewekwa kama mawasiliano ya biashara kwenye footer ya ukurasa.
- Malipo ya M-Pesa, Airtel Money, HaloPesa na Mixx by Yas bado HAYAJALUNGANISHWA. Usikusanye malipo kupitia ukurasa huu mpaka gateway rasmi iwekwe na kufanyiwa majaribio.

HATUA ZA KUFUNGA:
1. Sakinisha Node.js LTS (toleo la sasa la LTS) kutoka https://nodejs.org/
2. Fungua ZIP hii na utoe (Extract) folda ya bks_market_project.
3. Ndani ya folda, nakili .env.example na uipe jina .env.
   Windows inaweza kuficha viendelezi. Hakikisha jina ni .env, si .env.txt.
4. Fungua .env kwa Notepad:
   - Badilisha SESSION_SECRET kwa mfululizo mrefu wa herufi/namba wa siri.
   - Badilisha ADMIN_PASSWORD kwa nenosiri jipya, la kipekee, lenye herufi kubwa/ndogo, namba na alama.
   - ADMIN_USERNAME unaweza kuiacha BKSADMIN.
   - Namba ya biashara tayari imejazwa.
5. Fungua Command Prompt ndani ya folda hiyo.
6. Endesha:
   npm install
   npm start
7. Kwenye kompyuta fungua: http://localhost:3000
8. Kwenye simu iliyounganishwa na Wi-Fi moja na kompyuta, fungua http://IP-YA-KOMPYUTA:3000
   (Tumia ipconfig kwenye Command Prompt kupata IPv4 Address. Usifungue port hii moja kwa moja kwenye internet.)
9. Ingia Admin: http://localhost:3000/admin/login
   Username: BKSADMIN
   Password: lile uliloweka kwenye .env.

VIPENGELE VILIVYOPO:
- Ukurasa unaojibadilisha kwa simu na kompyuta.
- Fomu ya kuwasilisha tangazo.
- Picha za JPG/PNG/WEBP (kiwango cha juu 3MB).
- Matangazo mapya husubiri idhini ya Admin.
- Admin anaweza kuidhinisha au kufuta tangazo.
- WhatsApp na kupiga simu kwa namba ya muuzaji kwenye kila tangazo.

KABLA YA KUIWEKA HEWANI:
Tunahitaji kuongeza HTTPS, hifadhi ya picha inayodumu, ulinzi/backup, sera za faragha na masharti, na kuunganisha payment gateway rasmi yenye callback/webhook ya kuthibitisha malipo. Admin na wateja hawapaswi kuingiza PIN zao za mobile money kwenye BKS MARKET.
