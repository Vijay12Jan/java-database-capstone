/*
  Import getAllAppointments to fetch appointments from the backend
  Import createPatientRow to generate a table row for each patient appointment


  Get the table body where patient rows will be added
  Initialize selectedDate with today's date in 'YYYY-MM-DD' format
  Get the saved token from localStorage (used for authenticated API calls)
  Initialize patientName to null (used for filtering by name)


  Add an 'input' event listener to the search bar
  On each keystroke:
    - Trim and check the input value
    - If not empty, use it as the patientName for filtering
    - Else, reset patientName to "null" (as expected by backend)
    - Reload the appointments list with the updated filter


  Add a click listener to the "Today" button
  When clicked:
    - Set selectedDate to today's date
    - Update the date picker UI to match
    - Reload the appointments for today


  Add a change event listener to the date picker
  When the date changes:
    - Update selectedDate with the new value
    - Reload the appointments for that specific date


  Function: loadAppointments
  Purpose: Fetch and display appointments based on selected date and optional patient name

  Step 1: Call getAllAppointments with selectedDate, patientName, and token
  Step 2: Clear the table body content before rendering new rows

  Step 3: If no appointments are returned:
    - Display a message row: "No Appointments found for today."

  Step 4: If appointments exist:
    - Loop through each appointment and construct a 'patient' object with id, name, phone, and email
    - Call createPatientRow to generate a table row for the appointment
    - Append each row to the table body

  Step 5: Catch and handle any errors during fetch:
    - Show a message row: "Error loading appointments. Try again later."


  When the page is fully loaded (DOMContentLoaded):
    - Call renderContent() (assumes it sets up the UI layout)
    - Call loadAppointments() to display today's appointments by default
*/

import { getAllAppointments } from './services/appointmentRecordService.js';
import { createPatientRow } from './components/patientRows.js';

// Get the table body where patient rows will be added
const tableBody = document.getElementById('patientTableBody');

// Initialize selectedDate with today's date in 'YYYY-MM-DD' format
let selectedDate = new Date().toISOString().split('T')[0];

// Get the saved token from localStorage
const token = localStorage.getItem('token');

// Initialize patientName to null (used for filtering by name)
let patientName = null;

// Search bar 'input' event listener
const searchBar = document.getElementById('searchBar');
if (searchBar) {
    searchBar.addEventListener('input', () => {
        const trimmedValue = searchBar.value.trim();
        patientName = trimmedValue !== '' ? trimmedValue : 'null';
        loadAppointments();
    });
}

// "Today" button click listener
const todayButton = document.getElementById('todayButton');
if (todayButton) {
    todayButton.addEventListener('click', () => {
        selectedDate = new Date().toISOString().split('T')[0];
        const datePicker = document.getElementById('datePicker');
        if (datePicker) {
            datePicker.value = selectedDate;
        }
        loadAppointments();
    });
}

// Date picker 'change' event listener
const datePicker = document.getElementById('datePicker');
if (datePicker) {
    datePicker.value = selectedDate; // Sync initial UI value
    datePicker.addEventListener('change', () => {
        selectedDate = datePicker.value;
        loadAppointments();
    });
}

/**
 * Fetch and display appointments based on selected date and optional patient name
 */
async function loadAppointments() {
    try {
        // Step 1: Call getAllAppointments with selectedDate, patientName, and token
        const appointments = await getAllAppointments(selectedDate, patientName, token);

        // Step 2: Clear the table body content before rendering new rows
        tableBody.innerHTML = '';

        // Step 3: If no appointments are returned
        if (!appointments || appointments.length === 0) {
            tableBody.innerHTML = `
        <tr>
          <td colspan="5" class="noPatientRecord">No Appointments found for today.</td>
        </tr>
      `;
            return;
        }

        // Step 4: Loop through each appointment and render row
        appointments.forEach((appointment) => {
            const patient = {
                id: appointment.patientId,
                name: appointment.patientName,
                phone: appointment.patientPhone,
                email: appointment.patientEmail,
            };

            const row = createPatientRow(patient, appointment.id, appointment.doctorId);
            tableBody.appendChild(row);
        });
    } catch (error) {
        // Step 5: Catch and handle any errors during fetch
        console.error('Error loading appointments:', error);
        tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="noPatientRecord">Error loading appointments. Try again later.</td>
      </tr>
    `;
    }
}

// When the page is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    if (typeof renderContent === 'function') {
        renderContent();
    }
    loadAppointments();
});

