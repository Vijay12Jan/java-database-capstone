/*
  This script handles the admin dashboard functionality for managing doctors:
  - Loads all doctor cards
  - Filters doctors by name, time, or specialty
  - Adds a new doctor via modal form


  Attach a click listener to the "Add Doctor" button
  When clicked, it opens a modal form using openModal('addDoctor')


  When the DOM is fully loaded:
    - Call loadDoctorCards() to fetch and display all doctors


  Function: loadDoctorCards
  Purpose: Fetch all doctors and display them as cards

    Call getDoctors() from the service layer
    Clear the current content area
    For each doctor returned:
    - Create a doctor card using createDoctorCard()
    - Append it to the content div

    Handle any fetch errors by logging them


  Attach 'input' and 'change' event listeners to the search bar and filter dropdowns
  On any input change, call filterDoctorsOnChange()


  Function: filterDoctorsOnChange
  Purpose: Filter doctors based on name, available time, and specialty

    Read values from the search bar and filters
    Normalize empty values to null
    Call filterDoctors(name, time, specialty) from the service

    If doctors are found:
    - Render them using createDoctorCard()
    If no doctors match the filter:
    - Show a message: "No doctors found with the given filters."

    Catch and display any errors with an alert


  Function: renderDoctorCards
  Purpose: A helper function to render a list of doctors passed to it

    Clear the content area
    Loop through the doctors and append each card to the content area


  Function: adminAddDoctor
  Purpose: Collect form data and add a new doctor to the system

    Collect input values from the modal form
    - Includes name, email, phone, password, specialty, and available times

    Retrieve the authentication token from localStorage
    - If no token is found, show an alert and stop execution

    Build a doctor object with the form values

    Call saveDoctor(doctor, token) from the service

    If save is successful:
    - Show a success message
    - Close the modal and reload the page

    If saving fails, show an error message
*/

import { openModal, closeModal } from './components/modals.js';
import { getDoctors, filterDoctors, saveDoctor } from './services/doctorServices.js';
import { createDoctorCard } from './components/doctorCard.js';

// Attach click listener to "Add Doctor" button and filter controls once DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const addDoctorBtn = document.getElementById('addDocBtn');
    if (addDoctorBtn) {
        addDoctorBtn.addEventListener('click', () => {
            openModal('addDoctor');
        });
    }

    // Load all doctor cards on initial page load
    loadDoctorCards();

    // Attach 'input' and 'change' event listeners to search bar and filter dropdowns
    const searchBar = document.getElementById('searchBar');
    const filterTime = document.getElementById('filterTime');
    const filterSpecialty = document.getElementById('filterSpecialty');

    if (searchBar) {
        searchBar.addEventListener('input', filterDoctorsOnChange);
    }
    if (filterTime) {
        filterTime.addEventListener('change', filterDoctorsOnChange);
    }
    if (filterSpecialty) {
        filterSpecialty.addEventListener('change', filterDoctorsOnChange);
    }
});

/**
 * Fetch all doctors and display them as cards
 */
async function loadDoctorCards() {
    try {
        const doctors = await getDoctors();
        const contentDiv = document.getElementById('content');
        contentDiv.innerHTML = '';

        doctors.forEach((doctor) => {
            const card = createDoctorCard(doctor);
            contentDiv.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading doctor cards:', error);
    }
}

/**
 * Filter doctors based on name, available time, and specialty
 */
async function filterDoctorsOnChange() {
    try {
        const nameInput = document.getElementById('searchBar').value.trim();
        const timeInput = document.getElementById('filterTime').value;
        const specialtyInput = document.getElementById('filterSpecialty').value;

        // Normalize empty values to null
        const name = nameInput || null;
        const time = timeInput || null;
        const specialty = specialtyInput || null;

        const result = await filterDoctors(name, time, specialty);
        const doctors = result.doctors || [];

        if (doctors.length > 0) {
            renderDoctorCards(doctors);
        } else {
            const contentDiv = document.getElementById('content');
            contentDiv.innerHTML = '<p>No doctors found with the given filters.</p>';
        }
    } catch (error) {
        console.error('Error filtering doctors:', error);
        alert('An error occurred while filtering doctors.');
    }
}

/**
 * Helper function to render a list of doctors passed to it
 */
function renderDoctorCards(doctors) {
    const contentDiv = document.getElementById('content');
    contentDiv.innerHTML = '';

    doctors.forEach((doctor) => {
        const card = createDoctorCard(doctor);
        contentDiv.appendChild(card);
    });
}

/**
 * Collect form data and add a new doctor to the system
 */
window.adminAddDoctor = async function () {
    try {
        // Collect input values from the modal form
        const name = document.getElementById('doctorName').value.trim();
        const email = document.getElementById('doctorEmail').value.trim();
        const phone = document.getElementById('doctorPhone').value.trim();
        const password = document.getElementById('doctorPassword').value;
        const specialty = document.getElementById('doctorSpecialty').value;

        // Collect selected available times (e.g., from checked checkboxes)
        const availableTimes = Array.from(
            document.querySelectorAll('input[name="availableTimes"]:checked')
        ).map((checkbox) => checkbox.value);

        // Retrieve authentication token from localStorage
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Authentication token missing. Please log in again.');
            return;
        }

        // Build doctor object
        const doctor = {
            name,
            email,
            phone,
            password,
            specialty,
            availableTimes,
        };

        // Call saveDoctor service
        const response = await saveDoctor(doctor, token);

        if (response.success) {
            alert(response.message || 'Doctor added successfully!');
            if (typeof closeModal === 'function') {
                closeModal('addDoctor');
            }
            window.location.reload();
        } else {
            alert(response.message || 'Failed to add doctor.');
        }
    } catch (error) {
        console.error('Error adding doctor:', error);
        alert('An unexpected error occurred while adding the doctor.');
    }
};

