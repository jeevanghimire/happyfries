import 'server-only';
import { google, sheets_v4 } from 'googleapis';

// Types
export interface PhoneNumberEntry {
  phoneNumber: string;
  createdAt: string;
  spinsUsed: number;
  lastSpinAt?: string;
  discountsWon: number[]; // Array of discount numbers
}

// Google Sheets client singleton (server-side only)
let sheetsClient: sheets_v4.Sheets | null = null;

function getSheetsClient(): sheets_v4.Sheets {
  if (sheetsClient) return sheetsClient;

  const clientEmail = process.env.GOOGLE_SHEETS_CLIENT_EMAIL;
  const privateKey = process.env.GOOGLE_SHEETS_PRIVATE_KEY?.replace(/\\n/g, '\n');
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID;

  if (!clientEmail || !privateKey || !spreadsheetId) {
    throw new Error('Missing Google Sheets configuration. Check .env.local');
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });

  sheetsClient = google.sheets({ version: 'v4', auth });
  return sheetsClient;
}

// Sheet name
const SHEET_NAME = 'PhoneNumbers';

// Initialize sheet with headers if needed
export async function initializeSheet(): Promise<void> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!;

  try {
    // Check if sheet exists
    const response = await sheets.spreadsheets.get({
      spreadsheetId,
      ranges: [SHEET_NAME],
    });

    const sheetExists = response.data.sheets?.some(
      (s) => s.properties?.title === SHEET_NAME
    );

    if (!sheetExists) {
      // Create sheet with headers
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: SHEET_NAME,
                },
              },
            },
          ],
        },
      });

      // Add headers
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${SHEET_NAME}!A1:F1`,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [
            ['Phone Number', 'Created At', 'Spins Used', 'Last Spin At', 'Discounts Won', 'Total Spins'],
          ],
        },
      });
    }
  } catch (error) {
    console.error('Error initializing sheet:', error);
    throw error;
  }
}

// Save or update phone number
export async function savePhoneNumber(phoneNumber: string): Promise<PhoneNumberEntry> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!;

  // First, check if phone number exists
  const existingEntry = await getPhoneNumberEntry(phoneNumber);

  const now = new Date().toISOString();

  if (existingEntry) {
    // Update existing entry - increment spins used
    const rowIndex = existingEntry.rowIndex;
    const updatedSpinsUsed = existingEntry.spinsUsed + 1;

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${SHEET_NAME}!C${rowIndex}:E${rowIndex}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[updatedSpinsUsed, now, JSON.stringify(existingEntry.discountsWon)]],
      },
    });

    return {
      ...existingEntry,
      spinsUsed: updatedSpinsUsed,
      lastSpinAt: now,
    };
  } else {
    // Create new entry
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${SHEET_NAME}!A:F`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: {
        values: [[phoneNumber, now, 1, now, '[]', 5]],
      },
    });

    return {
      phoneNumber,
      createdAt: now,
      spinsUsed: 1,
      lastSpinAt: now,
      discountsWon: [],
    };
  }
}

// Get phone number entry
export async function getPhoneNumberEntry(phoneNumber: string): Promise<(PhoneNumberEntry & { rowIndex: number }) | null> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!;

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_NAME}!A:F`,
  });

  const rows = response.data.values;
  if (!rows || rows.length <= 1) return null; // Only headers

  // Find the phone number (skip header row)
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row[0] === phoneNumber) {
      return {
        phoneNumber: row[0],
        createdAt: row[1],
        spinsUsed: parseInt(row[2]) || 0,
        lastSpinAt: row[3],
        discountsWon: row[4] ? JSON.parse(row[4]) : [],
        rowIndex: i + 1, // 1-indexed for sheets
      };
    }
  }

  return null;
}

// Get all phone numbers (for admin/viewing)
export async function getAllPhoneNumbers(): Promise<PhoneNumberEntry[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!;

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${SHEET_NAME}!A:F`,
  });

  const rows = response.data.values;
  if (!rows || rows.length <= 1) return [];

  return rows.slice(1).map((row) => ({
    phoneNumber: row[0],
    createdAt: row[1],
    spinsUsed: parseInt(row[2]) || 0,
    lastSpinAt: row[3],
    discountsWon: row[4] ? JSON.parse(row[4]) : [],
  }));
}

// Update discounts won for a phone number
export async function updateDiscountsWon(phoneNumber: string, discounts: number[]): Promise<void> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEETS_SPREADSHEET_ID!;

  const entry = await getPhoneNumberEntry(phoneNumber);
  if (!entry) return;

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${SHEET_NAME}!E${entry.rowIndex}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [[JSON.stringify(discounts)]],
    },
  });
}

// Validate phone number format
export function validatePhoneNumber(phone: string): boolean {
  // Basic validation - adjust regex for your country format
  const cleaned = phone.replace(/\D/g, '');
  // Assuming 10-digit phone numbers (adjust as needed)
  return cleaned.length >= 10 && cleaned.length <= 15;
}

// Format phone number for display
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  if (cleaned.length === 11 && cleaned[0] === '1') {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}