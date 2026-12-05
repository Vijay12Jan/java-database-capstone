package com.project.back_end.services;

import com.project.back_end.models.Appointment;
import com.project.back_end.models.Doctor;
import com.project.back_end.models.Patient;
import com.project.back_end.repo.AppointmentRepository;
import com.project.back_end.repo.DoctorRepository;
import com.project.back_end.repo.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class AppointmentService {
// 1. **Add @Service Annotation**:
//    - To indicate that this class is a service layer class for handling business logic.
//    - The `@Service` annotation should be added before the class declaration to mark it as a Spring service component.
//    - Instruction: Add `@Service` above the class definition.

    private final AppointmentRepository appointmentRepository;
    private final com.project.back_end.services.Service service;
    private final TokenService tokenService;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
// 2. **Constructor Injection for Dependencies**:
//    - The `AppointmentService` class requires several dependencies like `AppointmentRepository`, `Service`, `TokenService`, `PatientRepository`, and `DoctorRepository`.
//    - These dependencies should be injected through the constructor.
//    - Instruction: Ensure constructor injection is used for proper dependency management in Spring.
    public AppointmentService(
            AppointmentRepository appointmentRepository,
            com.project.back_end.services.Service service,
            TokenService tokenService,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository) {
        this.appointmentRepository = appointmentRepository;
        this.service = service;
        this.tokenService = tokenService;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
    }
// 3. **Add @Transactional Annotation for Methods that Modify Database**:
//    - The methods that modify or update the database should be annotated with `@Transactional` to ensure atomicity and consistency of the operations.
//    - Instruction: Add the `@Transactional` annotation above methods that interact with the database, especially those modifying data.

// 4. **Book Appointment Method**:
//    - Responsible for saving the new appointment to the database.
//    - If the save operation fails, it returns `0`; otherwise, it returns `1`.
//    - Instruction: Ensure that the method handles any exceptions and returns an appropriate result code.
    @Transactional
    public int bookAppointment(Appointment appointment) {
        try {
            appointmentRepository.save(appointment);
            return 1;
        } catch (Exception e) {
            return 0;
        }
    }
// 5. **Update Appointment Method**:
//    - This method is used to update an existing appointment based on its ID.
//    - It validates whether the patient ID matches, checks if the appointment is available for updating, and ensures that the doctor is available at the specified time.
//    - If the update is successful, it saves the appointment; otherwise, it returns an appropriate error message.
//    - Instruction: Ensure proper validation and error handling is included for appointment updates.
    @Transactional
    public ResponseEntity<Map<String, String>> updateAppointment(Appointment appointment) {
        Map<String, String> response = new HashMap<>();

        Optional<Appointment> existingOpt = appointmentRepository.findById(appointment.getId());
        if (existingOpt.isEmpty()) {
            response.put("message", "Appointment not found");
            return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
        }

        Appointment existingAppointment = existingOpt.get();

        // Validate whether the patient ID matches
        if (!existingAppointment.getPatient().getId().equals(appointment.getPatient().getId())) {
            response.put("message", "Patient ID mismatch. Unauthorized to update this appointment.");
            return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
        }

        // Validate if the appointment slot/doctor is available via your shared Service class
        int validationStatus = service.validateAppointment(appointment);
        if (validationStatus == -1) {
            response.put("message", "Doctor not found");
            return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
        } else if (validationStatus == 0) {
            response.put("message", "Doctor is not available at the selected time");
            return new ResponseEntity<>(response, HttpStatus.CONFLICT);
        }

        // Update fields and save
        existingAppointment.setAppointmentTime(appointment.getAppointmentTime());
        existingAppointment.setStatus(appointment.getStatus());
        appointmentRepository.save(existingAppointment);

        response.put("message", "Appointment updated successfully");
        return new ResponseEntity<>(response, HttpStatus.OK);
    }

// 6. **Cancel Appointment Method**:
//    - This method cancels an appointment by deleting it from the database.
//    - It ensures the patient who owns the appointment is trying to cancel it and handles possible errors.
//    - Instruction: Make sure that the method checks for the patient ID match before deleting the appointment.
@Transactional
public ResponseEntity<Map<String, String>> cancelAppointment(long id, String token) {
    Map<String, String> response = new HashMap<>();

    Optional<Appointment> existingOpt = appointmentRepository.findById(id);
    if (existingOpt.isEmpty()) {
        response.put("message", "Appointment not found");
        return new ResponseEntity<>(response, HttpStatus.NOT_FOUND);
    }

    Appointment existingAppointment = existingOpt.get();

    // Extract patient from token to verify ownership
    String email = tokenService.extractEmail(token);
    Patient patient = patientRepository.findByEmail(email);

    if (patient == null || !existingAppointment.getPatient().getId().equals(patient.getId())) {
        response.put("message", "Unauthorized: You can only cancel your own appointments");
        return new ResponseEntity<>(response, HttpStatus.UNAUTHORIZED);
    }

    appointmentRepository.delete(existingAppointment);
    response.put("message", "Appointment canceled successfully");
    return new ResponseEntity<>(response, HttpStatus.OK);
}
// 7. **Get Appointments Method**:
//    - This method retrieves a list of appointments for a specific doctor on a particular day, optionally filtered by the patient's name.
//    - It uses `@Transactional` to ensure that database operations are consistent and handled in a single transaction.
//    - Instruction: Ensure the correct use of transaction boundaries, especially when querying the database for appointments.
@Transactional(readOnly = true)
public Map<String, Object> getAppointment(String pname, LocalDate date, String token) {
    Map<String, Object> result = new HashMap<>();

    String email = tokenService.extractEmail(token);
    Doctor doctor = doctorRepository.findByEmail(email);

    if (doctor == null) {
        result.put("appointments", List.of());
        return result;
    }

    LocalDateTime startOfDay = date.atStartOfDay();
    LocalDateTime endOfDay = date.atTime(LocalTime.MAX);

    List<Appointment> appointments;
    if (pname != null && !pname.trim().isEmpty() && !pname.equalsIgnoreCase("null")) {
        appointments = appointmentRepository.findByDoctorIdAndPatient_NameContainingIgnoreCaseAndAppointmentTimeBetween(
                doctor.getId(), pname, startOfDay, endOfDay);
    } else {
        appointments = appointmentRepository.findByDoctorIdAndAppointmentTimeBetween(
                doctor.getId(), startOfDay, endOfDay);
    }

    result.put("appointments", appointments);
    return result;
}
// 8. **Change Status Method**:
//    - This method updates the status of an appointment by changing its value in the database.
//    - It should be annotated with `@Transactional` to ensure the operation is executed in a single transaction.
//    - Instruction: Add `@Transactional` before this method to ensure atomicity when updating appointment status.

    @Transactional
    public void changeStatus(int status, long id) {
        appointmentRepository.updateStatus(status, id);
    }
}
