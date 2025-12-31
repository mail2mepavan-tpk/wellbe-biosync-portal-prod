# Credit Card Expense Scanner - TEST VERSION

## 🧪 This is a completely isolated test system

### What This Test Version Does:
1. **Upload credit card statements** (images only in test mode)
2. **OCR text extraction** using browser-based Tesseract.js
3. **Transaction parsing** from the extracted text
4. **Manual categorization** - Business vs Personal
5. **Restaurant detection** with extra fields
6. **Duplicate flagging** (not deletion)
7. **Export to CSV** for review

### How to Test:
1. Open `/test-expense-scanner/index.html` in your browser
2. Either:
   - Upload an image of a credit card statement (JPG/PNG)
   - Click "Load Sample Transactions" to test with dummy data
3. Review each transaction:
   - Mark as Business or Personal
   - Add description of what it was for
   - For restaurants: Add attendees and purpose
4. Export results as CSV

### Test Features:
- ✅ Completely isolated - no connection to main system
- ✅ No database changes - all in-memory
- ✅ Sample data for quick testing
- ✅ Basic OCR for image uploads
- ✅ Export to CSV to see results

### Keyboard Shortcuts:
- **B** - Mark as Business
- **P** - Mark as Personal  
- **Enter** - Next transaction

### What's Different from Production:
- **Test Mode**: Uses browser-based OCR (less accurate)
- **No AI**: Manual categorization only
- **No Database**: Nothing is saved permanently
- **Basic Parsing**: Simple pattern matching

### Production Version Would Have:
- Google Vision API for 99% accurate OCR
- AI-powered categorization suggestions
- Remembers your preferences
- Saves to permanent database
- PDF support
- Integration with accounting system

### Files Created:
- `/test-expense-scanner/index.html` - Main interface
- `/test-expense-scanner/expense-scanner.js` - All logic
- `/test-expense-scanner/README.md` - This file

### To Remove Test:
Simply delete the entire `/test-expense-scanner/` folder

## Try It Out!
This gives you a feel for how the system would work without any risk to your production data.