-- ============================================================
--  IS201 : Hospital Database Project
-- ============================================================
--  Run the file section by section (see the STEP headers).
-- ============================================================

-- ============================================================
-- STEP 1 : Create the database
-- ============================================================
DROP DATABASE IF EXISTS hospital;
CREATE DATABASE hospital;
USE hospital;

-- ============================================================
-- STEP 2 : Create the tables
-- ============================================================

-- Lookup table (reference table)
CREATE TABLE Specialty (
    specialty_id   INT AUTO_INCREMENT PRIMARY KEY,
    specialty_name VARCHAR(60) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE Department (
    dept_id   INT AUTO_INCREMENT PRIMARY KEY,
    dept_name VARCHAR(60) NOT NULL UNIQUE,
    location  VARCHAR(60) NOT NULL,
    phone     VARCHAR(20)
) ENGINE=InnoDB;

CREATE TABLE Doctor (
    doctor_id    INT AUTO_INCREMENT PRIMARY KEY,
    first_name   VARCHAR(40) NOT NULL,
    last_name    VARCHAR(40) NOT NULL,
    gender       ENUM('Male','Female') NOT NULL,
    phone        VARCHAR(20),
    email        VARCHAR(80) UNIQUE,
    hire_date    DATE NOT NULL,
    salary       DECIMAL(10,2) NOT NULL,
    dept_id      INT NOT NULL,
    specialty_id INT NOT NULL,
    CONSTRAINT fk_doctor_dept      FOREIGN KEY (dept_id)      REFERENCES Department(dept_id),
    CONSTRAINT fk_doctor_specialty FOREIGN KEY (specialty_id) REFERENCES Specialty(specialty_id)
) ENGINE=InnoDB;

CREATE TABLE Patient (
    patient_id   INT AUTO_INCREMENT PRIMARY KEY,
    first_name   VARCHAR(40) NOT NULL,
    last_name    VARCHAR(40) NOT NULL,
    gender       ENUM('Male','Female') NOT NULL,
    birth_date   DATE NOT NULL,
    phone        VARCHAR(20),
    address      VARCHAR(120),
    blood_type   VARCHAR(3),
    insurance_no VARCHAR(30) UNIQUE
) ENGINE=InnoDB;

CREATE TABLE Room (
    room_id     INT AUTO_INCREMENT PRIMARY KEY,
    room_number VARCHAR(10) NOT NULL UNIQUE,
    room_type   ENUM('Single','Double','ICU','Operation') NOT NULL,
    floor       INT NOT NULL,
    daily_rate  DECIMAL(8,2) NOT NULL,
    status      ENUM('Available','Occupied','Maintenance') NOT NULL DEFAULT 'Available'
) ENGINE=InnoDB;

CREATE TABLE Appointment (
    appointment_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id     INT NOT NULL,
    doctor_id      INT NOT NULL,
    appt_date      DATE NOT NULL,
    appt_time      TIME NOT NULL,
    reason         VARCHAR(120),
    status         ENUM('Scheduled','Completed','Cancelled') NOT NULL DEFAULT 'Scheduled',
    CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES Patient(patient_id),
    CONSTRAINT fk_appt_doctor  FOREIGN KEY (doctor_id)  REFERENCES Doctor(doctor_id)
) ENGINE=InnoDB;

CREATE TABLE Admission (
    admission_id   INT AUTO_INCREMENT PRIMARY KEY,
    patient_id     INT NOT NULL,
    doctor_id      INT NOT NULL,
    room_id        INT NOT NULL,
    admission_date DATE NOT NULL,
    discharge_date DATE,
    diagnosis      VARCHAR(150),
    CONSTRAINT fk_adm_patient FOREIGN KEY (patient_id) REFERENCES Patient(patient_id),
    CONSTRAINT fk_adm_doctor  FOREIGN KEY (doctor_id)  REFERENCES Doctor(doctor_id),
    CONSTRAINT fk_adm_room    FOREIGN KEY (room_id)    REFERENCES Room(room_id)
) ENGINE=InnoDB;

CREATE TABLE Medicine (
    medicine_id   INT AUTO_INCREMENT PRIMARY KEY,
    medicine_name VARCHAR(60) NOT NULL,
    category      VARCHAR(40) NOT NULL,
    price         DECIMAL(8,2) NOT NULL,
    stock_qty     INT NOT NULL DEFAULT 0,
    expiry_date   DATE NOT NULL
) ENGINE=InnoDB;

CREATE TABLE Prescription (
    prescription_id INT AUTO_INCREMENT PRIMARY KEY,
    patient_id      INT NOT NULL,
    doctor_id       INT NOT NULL,
    admission_id    INT,
    presc_date      DATE NOT NULL,
    notes           VARCHAR(150),
    CONSTRAINT fk_pre_patient   FOREIGN KEY (patient_id)   REFERENCES Patient(patient_id),
    CONSTRAINT fk_pre_doctor    FOREIGN KEY (doctor_id)    REFERENCES Doctor(doctor_id),
    CONSTRAINT fk_pre_admission FOREIGN KEY (admission_id) REFERENCES Admission(admission_id)
) ENGINE=InnoDB;

CREATE TABLE PrescriptionItem (
    prescription_id INT NOT NULL,
    medicine_id     INT NOT NULL,
    dosage          VARCHAR(40) NOT NULL,
    quantity        INT NOT NULL,
    PRIMARY KEY (prescription_id, medicine_id),
    CONSTRAINT fk_item_presc    FOREIGN KEY (prescription_id) REFERENCES Prescription(prescription_id),
    CONSTRAINT fk_item_medicine FOREIGN KEY (medicine_id)     REFERENCES Medicine(medicine_id)
) ENGINE=InnoDB;

CREATE TABLE Bill (
    bill_id      INT AUTO_INCREMENT PRIMARY KEY,
    patient_id   INT NOT NULL,
    admission_id INT,
    bill_date    DATE NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_amount  DECIMAL(10,2) NOT NULL DEFAULT 0,
    status       ENUM('Paid','Partial','Unpaid') NOT NULL DEFAULT 'Unpaid',
    CONSTRAINT fk_bill_patient   FOREIGN KEY (patient_id)   REFERENCES Patient(patient_id),
    CONSTRAINT fk_bill_admission FOREIGN KEY (admission_id) REFERENCES Admission(admission_id)
) ENGINE=InnoDB;

-- ============================================================
-- STEP 3 : Insert the data  (30 rows in every table)
-- ============================================================

INSERT INTO Specialty (specialty_name) VALUES
('Cardiology'),
('Pediatrics'),
('Orthopedics'),
('Radiology'),
('General Surgery'),
('Dermatology'),
('Neurology'),
('Internal Medicine'),
('Obstetrics and Gynecology'),
('Urology'),
('Ophthalmology'),
('Ear, Nose and Throat'),
('Psychiatry'),
('Anesthesiology'),
('Critical Care'),
('Oncology'),
('Nephrology'),
('Gastroenterology'),
('Pulmonology'),
('Endocrinology'),
('Rheumatology'),
('Hematology'),
('Plastic Surgery'),
('Physical Therapy'),
('Dentistry'),
('Pathology'),
('Clinical Nutrition'),
('Clinical Pharmacology'),
('Emergency Medicine'),
('Family Medicine');

INSERT INTO Department (dept_name, location, phone) VALUES
('Cardiology', 'Building B - Floor 2', '0223451101'),
('Pediatrics', 'Building C - Floor 3', '0223451102'),
('Orthopedics', 'Building A - Floor 4', '0223451103'),
('Radiology', 'Building B - Floor 1', '0223451104'),
('Emergency', 'Building C - Floor 2', '0223451105'),
('General Surgery', 'Building A - Floor 3', '0223451106'),
('Dermatology', 'Building B - Floor 4', '0223451107'),
('Neurology', 'Building C - Floor 1', '0223451108'),
('Internal Medicine', 'Building A - Floor 2', '0223451109'),
('Gynecology', 'Building B - Floor 3', '0223451110'),
('Urology', 'Building C - Floor 4', '0223451111'),
('Ophthalmology', 'Building A - Floor 1', '0223451112'),
('ENT', 'Building B - Floor 2', '0223451113'),
('Psychiatry', 'Building C - Floor 3', '0223451114'),
('Anesthesia', 'Building A - Floor 4', '0223451115'),
('Intensive Care', 'Building B - Floor 1', '0223451116'),
('Oncology', 'Building C - Floor 2', '0223451117'),
('Nephrology', 'Building A - Floor 3', '0223451118'),
('Gastroenterology', 'Building B - Floor 4', '0223451119'),
('Pulmonology', 'Building C - Floor 1', '0223451120'),
('Endocrinology', 'Building A - Floor 2', '0223451121'),
('Rheumatology', 'Building B - Floor 3', '0223451122'),
('Hematology', 'Building C - Floor 4', '0223451123'),
('Plastic Surgery', 'Building A - Floor 1', '0223451124'),
('Physiotherapy', 'Building B - Floor 2', '0223451125'),
('Dentistry', 'Building C - Floor 3', '0223451126'),
('Pathology', 'Building A - Floor 4', '0223451127'),
('Nutrition', 'Building B - Floor 1', '0223451128'),
('Pharmacy', 'Building C - Floor 2', '0223451129'),
('Laboratory', 'Building A - Floor 3', '0223451130');

INSERT INTO Doctor (first_name,last_name,gender,phone,email,hire_date,salary,dept_id,specialty_id) VALUES
('Mohamed','Ahmed','Male','01001234501','doctor1@hospital.com','2012-01-01',18000.00,1,1),
('Nour','Ibrahim','Female','01001234502','doctor2@hospital.com','2013-02-02',18550.00,2,2),
('Khaled','Mostafa','Male','01001234503','doctor3@hospital.com','2014-03-03',19100.00,3,3),
('Dina','Hassan','Female','01001234504','doctor4@hospital.com','2015-04-04',19650.00,4,4),
('Omar','Samir','Male','01001234505','doctor5@hospital.com','2016-05-05',20200.00,5,5),
('Aya','Fathy','Female','01001234506','doctor6@hospital.com','2017-06-06',20750.00,6,6),
('Mostafa','Adel','Male','01001234507','doctor7@hospital.com','2018-07-07',21300.00,7,7),
('Reem','Kamal','Female','01001234508','doctor8@hospital.com','2019-08-08',21850.00,8,8),
('Sherif','Tarek','Male','01001234509','doctor9@hospital.com','2020-09-09',22400.00,9,9),
('Amira','Said','Female','01001234510','doctor10@hospital.com','2021-10-10',22950.00,10,10),
('Karim','Mahmoud','Male','01001234511','doctor11@hospital.com','2022-11-11',23500.00,11,11),
('Doaa','Sami','Female','01001234512','doctor12@hospital.com','2023-12-12',24050.00,12,12),
('Bassem','Fouad','Male','01001234513','doctor13@hospital.com','2012-01-13',24600.00,13,13),
('Rana','Youssef','Female','01001234514','doctor14@hospital.com','2013-02-14',25150.00,14,14),
('Ashraf','Nabil','Male','01001234515','doctor15@hospital.com','2014-03-15',25700.00,15,15),
('Soha','Gamal','Female','01001234516','doctor16@hospital.com','2015-04-16',26250.00,16,16),
('Ziad','Shawky','Male','01001234517','doctor17@hospital.com','2016-05-17',26800.00,17,17),
('Farida','Saleh','Female','01001234518','doctor18@hospital.com','2017-06-18',27350.00,18,18),
('Hazem','Maged','Male','01001234519','doctor19@hospital.com','2018-07-19',27900.00,19,19),
('Heba','Rady','Female','01001234520','doctor20@hospital.com','2019-08-20',28450.00,20,20),
('Mohamed','Hosny','Male','01001234521','doctor21@hospital.com','2020-09-21',29000.00,21,21),
('Nour','Waheed','Female','01001234522','doctor22@hospital.com','2021-10-22',29550.00,22,22),
('Khaled','Zaki','Male','01001234523','doctor23@hospital.com','2022-11-23',30100.00,23,23),
('Dina','Hatem','Female','01001234524','doctor24@hospital.com','2023-12-24',30650.00,24,24),
('Omar','Sobhy','Male','01001234525','doctor25@hospital.com','2012-01-25',31200.00,25,25),
('Aya','Emad','Female','01001234526','doctor26@hospital.com','2013-02-26',31750.00,26,26),
('Mostafa','Hesham','Male','01001234527','doctor27@hospital.com','2014-03-27',32300.00,27,27),
('Reem','Ramadan','Female','01001234528','doctor28@hospital.com','2015-04-01',32850.00,28,28),
('Sherif','Diab','Male','01001234529','doctor29@hospital.com','2016-05-02',33400.00,29,29),
('Amira','Farid','Female','01001234530','doctor30@hospital.com','2017-06-03',33950.00,30,30);

INSERT INTO Patient (first_name,last_name,gender,birth_date,phone,address,blood_type,insurance_no) VALUES
('Ali','Mahmoud','Male','1985-04-12','01111000001','Giza - Kirdasa','A+','INS1001'),
('Huda','Sami','Female','1992-08-25','01111000002','Cairo - Nasr City','O+','INS1002'),
('Mostafa','Kamal','Male','1978-01-30','01111000003','Cairo - Helwan','B+','INS1003'),
('Aya','Hassan','Female','2001-11-14','01111000004','Giza - Dokki','AB+','INS1004'),
('Tamer','Fouad','Male','1969-06-02','01111000005','Cairo - Maadi','A-','INS1005'),
('Nada','Ibrahim','Female','1995-03-19','01111000006','Giza - Haram','O-','INS1006'),
('Sherif','Youssef','Male','1988-12-07','01111000007','Cairo - Shubra','B-','INS1007'),
('Reem','Adel','Female','2003-07-21','01111000008','Giza - Faisal','A+','INS1008'),
('Hany','Nabil','Male','1975-09-16','01111000009','Cairo - Abbassia','O+','INS1009'),
('Salma','Gamal','Female','1998-02-28','01111000010','Giza - Sheikh Zayed','AB-','INS1010'),
('Karim','Shawky','Male','1990-05-05','01111000011','Cairo - Mohandessin','A+','INS1011'),
('Amira','Saleh','Female','1983-10-11','01111000012','Giza - Agouza','O+','INS1012'),
('Fady','Maged','Male','2000-01-09','01111000013','Cairo - Zamalek','B+','INS1013'),
('Mariam','Tarek','Female','1971-04-27','01111000014','Giza - Kirdasa','A-','INS1014'),
('Bassem','Rady','Male','1986-08-13','01111000015','Cairo - Heliopolis','O+','INS1015'),
('Doaa','Hosny','Female','1993-12-01','01111000016','Giza - 6 October','AB+','INS1016'),
('Eslam','Waheed','Male','1999-06-23','01111000017','Cairo - Matareya','B+','INS1017'),
('Menna','Allah','Female','2002-09-04','01111000018','Giza - Boulaq','O-','INS1018'),
('Ashraf','Zaki','Male','1965-03-08','01111000019','Cairo - Sayeda Zeinab','A+','INS1019'),
('Rana','Hatem','Female','1997-07-30','01111000020','Giza - Warraq','B-','INS1020'),
('Wael','Sobhy','Male','1981-11-22','01111000021','Cairo - Nasr City','O+','INS1021'),
('Noha','Emad','Female','1994-02-15','01111000022','Giza - Dokki','A+','INS1022'),
('Ziad','Hesham','Male','2004-05-18','01111000023','Cairo - Mokattam','AB+','INS1023'),
('Soha','Ramadan','Female','1979-10-06','01111000024','Giza - Haram','O+','INS1024'),
('Amr','Diab','Male','1987-01-25','01111000025','Cairo - Ain Shams','B+','INS1025'),
('Yasmin','Farid','Female','1991-06-12','01111000026','Giza - Faisal','A-','INS1026'),
('Hazem','Nour','Male','1973-09-29','01111000027','Cairo - Shubra','O+','INS1027'),
('Farida','Osman','Female','2000-12-17','01111000028','Giza - Kirdasa','AB-','INS1028'),
('Sameh','Gaber','Male','1984-04-03','01111000029','Cairo - Helwan','B+','INS1029'),
('Laila','Mounir','Female','1996-08-08','01111000030','Giza - Agouza','O+','INS1030');

INSERT INTO Room (room_number,room_type,floor,daily_rate,status) VALUES
('101','Single',1,850.00,'Available'),
('102','Double',1,600.00,'Occupied'),
('103','ICU',1,1800.00,'Maintenance'),
('104','Operation',1,2500.00,'Available'),
('105','Single',1,850.00,'Occupied'),
('106','Double',1,600.00,'Maintenance'),
('107','ICU',1,1800.00,'Available'),
('108','Operation',1,2500.00,'Occupied'),
('109','Single',1,850.00,'Maintenance'),
('110','Double',1,600.00,'Available'),
('201','ICU',2,1800.00,'Occupied'),
('202','Operation',2,2500.00,'Maintenance'),
('203','Single',2,850.00,'Available'),
('204','Double',2,600.00,'Occupied'),
('205','ICU',2,1800.00,'Maintenance'),
('206','Operation',2,2500.00,'Available'),
('207','Single',2,850.00,'Occupied'),
('208','Double',2,600.00,'Maintenance'),
('209','ICU',2,1800.00,'Available'),
('210','Operation',2,2500.00,'Occupied'),
('301','Single',3,850.00,'Maintenance'),
('302','Double',3,600.00,'Available'),
('303','ICU',3,1800.00,'Occupied'),
('304','Operation',3,2500.00,'Maintenance'),
('305','Single',3,850.00,'Available'),
('306','Double',3,600.00,'Occupied'),
('307','ICU',3,1800.00,'Maintenance'),
('308','Operation',3,2500.00,'Available'),
('309','Single',3,850.00,'Occupied'),
('310','Double',3,600.00,'Maintenance');

INSERT INTO Appointment (patient_id,doctor_id,appt_date,appt_time,reason,status) VALUES
(1,1,'2026-09-02','09:00:00','Chest pain','Completed'),
(2,2,'2026-09-03','10:15:00','Child fever','Completed'),
(3,3,'2026-09-04','11:30:00','Knee pain','Completed'),
(4,4,'2026-09-05','12:45:00','Skin allergy','Completed'),
(5,5,'2026-09-06','13:00:00','High blood pressure','Completed'),
(6,6,'2026-09-07','14:15:00','Routine check','Completed'),
(7,7,'2026-09-08','15:30:00','Headache','Completed'),
(8,8,'2026-09-09','09:45:00','Vaccination','Completed'),
(9,9,'2026-09-10','10:00:00','Abdominal pain','Completed'),
(10,10,'2026-09-11','11:15:00','Follow up','Completed'),
(11,11,'2026-09-12','12:30:00','Back pain','Completed'),
(12,12,'2026-09-13','13:45:00','Diabetes follow up','Completed'),
(13,13,'2026-09-14','14:00:00','Wound check','Completed'),
(14,14,'2026-09-15','15:15:00','Palpitations','Completed'),
(15,15,'2026-09-16','09:30:00','X-ray review','Completed'),
(16,16,'2026-09-02','10:45:00','Ear infection','Completed'),
(17,17,'2026-09-03','11:00:00','Rash','Completed'),
(18,18,'2026-09-04','12:15:00','Anemia check','Completed'),
(19,19,'2026-09-05','13:30:00','Chest tightness','Completed'),
(20,20,'2026-09-06','14:45:00','Fracture follow up','Completed'),
(21,21,'2026-09-07','15:00:00','Hernia consult','Completed'),
(22,22,'2026-09-08','09:15:00','Thyroid check','Completed'),
(23,23,'2026-09-09','10:30:00','Flu symptoms','Completed'),
(24,24,'2026-09-10','11:45:00','ECG review','Completed'),
(25,25,'2026-09-11','12:00:00','Post-op check','Completed'),
(26,26,'2026-09-12','13:15:00','CT scan review','Completed'),
(27,27,'2026-09-13','14:30:00','Migraine','Cancelled'),
(28,28,'2026-09-14','15:45:00','Skin check','Scheduled'),
(29,29,'2026-09-15','09:00:00','Gallbladder consult','Scheduled'),
(30,30,'2026-09-16','10:15:00','Shoulder pain','Scheduled');

INSERT INTO Admission (patient_id,doctor_id,room_id,admission_date,discharge_date,diagnosis) VALUES
(1,1,1,'2026-09-01',NULL,'Acute chest pain'),
(2,2,2,'2026-09-02','2026-09-06','Hypertension crisis'),
(3,3,3,'2026-09-03','2026-09-07','Acute appendicitis'),
(4,4,4,'2026-09-04',NULL,'Post operation care'),
(5,5,5,'2026-09-05','2026-09-09','Heart arrhythmia'),
(6,6,6,'2026-09-06','2026-09-10','Inguinal hernia'),
(7,7,7,'2026-09-07',NULL,'Wound infection'),
(8,8,8,'2026-09-08','2026-09-12','Knee ligament injury'),
(9,9,9,'2026-09-09','2026-09-13','Lower back disc'),
(10,10,10,'2026-09-10',NULL,'Severe migraine'),
(11,11,11,'2026-09-11','2026-09-15','Pneumonia'),
(12,12,12,'2026-09-12','2026-09-16','Acute bronchitis'),
(13,13,13,'2026-09-13',NULL,'Renal colic'),
(14,14,14,'2026-09-14','2026-09-18','Gastroenteritis'),
(15,15,15,'2026-09-15','2026-09-19','Anemia'),
(16,16,16,'2026-09-01',NULL,'Thyroid disorder'),
(17,17,17,'2026-09-02','2026-09-06','Skin infection'),
(18,18,18,'2026-09-03','2026-09-07','Fracture of radius'),
(19,19,19,'2026-09-04',NULL,'Diabetic foot'),
(20,20,20,'2026-09-05','2026-09-09','Urinary tract infection'),
(21,21,21,'2026-09-06','2026-09-10','Cholecystitis'),
(22,22,22,'2026-09-07',NULL,'Acute tonsillitis'),
(23,23,23,'2026-09-08','2026-09-12','Dengue fever'),
(24,24,24,'2026-09-09','2026-09-13','Asthma attack'),
(25,25,25,'2026-09-10',NULL,'Cellulitis'),
(26,26,26,'2026-09-11','2026-09-15','Vertigo'),
(27,27,27,'2026-09-12','2026-09-16','Peptic ulcer'),
(28,28,28,'2026-09-13',NULL,'Kidney stone'),
(29,29,29,'2026-09-14','2026-09-18','Sinusitis'),
(30,30,30,'2026-09-15','2026-09-19','Hypertensive emergency');

INSERT INTO Medicine (medicine_name,category,price,stock_qty,expiry_date) VALUES
('Paracetamol 500mg','Analgesic',12.50,1200,'2027-05-01'),
('Amoxicillin 500mg','Antibiotic',45.00,600,'2027-02-15'),
('Ibuprofen 400mg','Analgesic',18.00,900,'2027-07-20'),
('Omeprazole 20mg','Antacid',30.00,450,'2027-03-10'),
('Metformin 850mg','Antidiabetic',55.00,700,'2027-09-01'),
('Atorvastatin 20mg','Lipid lowering',65.00,380,'2027-06-12'),
('Amlodipine 5mg','Antihypertensive',40.00,520,'2027-04-25'),
('Ceftriaxone 1g','Antibiotic',95.00,240,'2026-12-30'),
('Salbutamol Inhaler','Bronchodilator',120.00,150,'2027-08-05'),
('Insulin Glargine','Antidiabetic',340.00,90,'2027-01-31'),
('Cetirizine 10mg','Antihistamine',22.00,800,'2027-10-15'),
('Diclofenac Gel','Topical',38.00,300,'2027-05-30'),
('Vitamin D3 50000IU','Supplement',50.00,410,'2027-11-20'),
('Ondansetron 4mg','Antiemetic',28.00,260,'2027-03-18'),
('Ferrous Sulfate 200mg','Supplement',15.00,950,'2027-06-30'),
('Losartan 50mg','Antihypertensive',48.00,340,'2027-07-11'),
('Levothyroxine 50mcg','Hormone',36.00,280,'2027-08-22'),
('Azithromycin 500mg','Antibiotic',72.00,190,'2027-01-19'),
('Pantoprazole 40mg','Antacid',52.00,330,'2027-09-14'),
('Clopidogrel 75mg','Antiplatelet',88.00,210,'2027-04-02'),
('Furosemide 40mg','Diuretic',25.00,470,'2027-06-08'),
('Prednisolone 5mg','Corticosteroid',33.00,360,'2027-10-01'),
('Tramadol 50mg','Analgesic',60.00,170,'2027-03-27'),
('Heparin 5000IU','Anticoagulant',145.00,120,'2027-02-09'),
('Ranitidine 150mg','Antacid',20.00,540,'2027-05-16'),
('Ciprofloxacin 500mg','Antibiotic',58.00,300,'2027-08-30'),
('Calcium Carbonate 600mg','Supplement',26.00,620,'2027-11-05'),
('Ketoprofen 100mg','Analgesic',42.00,240,'2027-07-03'),
('Hydrocortisone Cream','Topical',31.00,290,'2027-09-25'),
('Magnesium Sulfate','Electrolyte',78.00,130,'2027-12-12');

INSERT INTO Prescription (patient_id,doctor_id,admission_id,presc_date,notes) VALUES
(1,1,1,'2026-09-01','Take after meals'),
(2,2,2,'2026-09-02','Monitor blood pressure daily'),
(3,3,3,'2026-09-03','Complete the full course'),
(4,4,4,'2026-09-04','Change dressing every day'),
(5,5,5,'2026-09-05','Avoid caffeine'),
(6,6,6,'2026-09-06','Physiotherapy recommended'),
(7,7,7,'2026-09-07','No heavy lifting'),
(8,8,8,'2026-09-08','Rest in dark room'),
(9,9,9,'2026-09-09','Drink plenty of water'),
(10,10,10,'2026-09-10','Follow up in two weeks'),
(11,11,11,'2026-09-11','Take after meals'),
(12,12,12,'2026-09-12','Monitor blood pressure daily'),
(13,13,13,'2026-09-13','Complete the full course'),
(14,14,14,'2026-09-14','Change dressing every day'),
(15,15,15,'2026-09-15','Avoid caffeine'),
(16,16,16,'2026-09-01','Physiotherapy recommended'),
(17,17,17,'2026-09-02','No heavy lifting'),
(18,18,18,'2026-09-03','Rest in dark room'),
(19,19,19,'2026-09-04','Drink plenty of water'),
(20,20,20,'2026-09-05','Follow up in two weeks'),
(21,21,21,'2026-09-06','Take after meals'),
(22,22,22,'2026-09-07','Monitor blood pressure daily'),
(23,23,23,'2026-09-08','Complete the full course'),
(24,24,24,'2026-09-09','Change dressing every day'),
(25,25,25,'2026-09-10','Avoid caffeine'),
(26,26,26,'2026-09-11','Physiotherapy recommended'),
(27,27,27,'2026-09-12','No heavy lifting'),
(28,28,28,'2026-09-13','Rest in dark room'),
(29,29,29,'2026-09-14','Drink plenty of water'),
(30,30,30,'2026-09-15','Follow up in two weeks');

INSERT INTO PrescriptionItem (prescription_id,medicine_id,dosage,quantity) VALUES
(1,1,'1 tablet x 3/day',7),
(2,8,'1 capsule x 2/day',14),
(3,15,'1 tablet x 1/day',21),
(4,22,'2 tablets x 2/day',28),
(5,29,'Apply twice daily',35),
(6,6,'1 tablet when needed',7),
(7,13,'1 inhaler x 2/day',14),
(8,20,'1 injection daily',21),
(9,27,'1 tablet x 3/day',28),
(10,4,'1 capsule x 2/day',35),
(11,11,'1 tablet x 1/day',7),
(12,18,'2 tablets x 2/day',14),
(13,25,'Apply twice daily',21),
(14,2,'1 tablet when needed',28),
(15,9,'1 inhaler x 2/day',35),
(16,16,'1 injection daily',7),
(17,23,'1 tablet x 3/day',14),
(18,30,'1 capsule x 2/day',21),
(19,7,'1 tablet x 1/day',28),
(20,14,'2 tablets x 2/day',35),
(21,21,'Apply twice daily',7),
(22,28,'1 tablet when needed',14),
(23,5,'1 inhaler x 2/day',21),
(24,12,'1 injection daily',28),
(25,19,'1 tablet x 3/day',35),
(26,26,'1 capsule x 2/day',7),
(27,3,'1 tablet x 1/day',14),
(28,10,'2 tablets x 2/day',21),
(29,17,'Apply twice daily',28),
(30,24,'1 tablet when needed',35);

INSERT INTO Bill (patient_id,admission_id,bill_date,total_amount,paid_amount,status) VALUES
(1,1,'2026-09-03',1200.00,1200.00,'Paid'),
(2,2,'2026-09-04',1680.00,672.00,'Partial'),
(3,3,'2026-09-05',2160.00,0.00,'Unpaid'),
(4,4,'2026-09-06',2640.00,2640.00,'Paid'),
(5,5,'2026-09-07',3120.00,1248.00,'Partial'),
(6,6,'2026-09-08',3600.00,0.00,'Unpaid'),
(7,7,'2026-09-09',4080.00,4080.00,'Paid'),
(8,8,'2026-09-10',4560.00,1824.00,'Partial'),
(9,9,'2026-09-11',5040.00,0.00,'Unpaid'),
(10,10,'2026-09-12',5520.00,5520.00,'Paid'),
(11,11,'2026-09-13',6000.00,2400.00,'Partial'),
(12,12,'2026-09-14',6480.00,0.00,'Unpaid'),
(13,13,'2026-09-15',6960.00,6960.00,'Paid'),
(14,14,'2026-09-16',7440.00,2976.00,'Partial'),
(15,15,'2026-09-17',7920.00,0.00,'Unpaid'),
(16,16,'2026-09-03',8400.00,8400.00,'Paid'),
(17,17,'2026-09-04',8880.00,3552.00,'Partial'),
(18,18,'2026-09-05',9360.00,0.00,'Unpaid'),
(19,19,'2026-09-06',9840.00,9840.00,'Paid'),
(20,20,'2026-09-07',10320.00,4128.00,'Partial'),
(21,21,'2026-09-08',10800.00,0.00,'Unpaid'),
(22,22,'2026-09-09',11280.00,11280.00,'Paid'),
(23,23,'2026-09-10',11760.00,4704.00,'Partial'),
(24,24,'2026-09-11',12240.00,0.00,'Unpaid'),
(25,25,'2026-09-12',12720.00,12720.00,'Paid'),
(26,26,'2026-09-13',13200.00,5280.00,'Partial'),
(27,27,'2026-09-14',13680.00,0.00,'Unpaid'),
(28,28,'2026-09-15',14160.00,14160.00,'Paid'),
(29,29,'2026-09-16',14640.00,5856.00,'Partial'),
(30,30,'2026-09-17',15120.00,0.00,'Unpaid');

-- ============================================================
-- STEP 4 : Queries
-- ============================================================

-- Q1) Every patient with their appointment and doctor name (INNER JOIN)
SELECT p.patient_id,
       CONCAT(p.first_name,' ',p.last_name) AS patient_name,
       a.appt_date,
       a.appt_time,
       CONCAT(d.first_name,' ',d.last_name) AS doctor_name,
       a.status
FROM Patient p
JOIN Appointment a ON a.patient_id = p.patient_id
JOIN Doctor d      ON d.doctor_id  = a.doctor_id
ORDER BY a.appt_date, a.appt_time;

-- Q2) Number of appointments per doctor (COUNT + GROUP BY + HAVING)
SELECT CONCAT(d.first_name,' ',d.last_name) AS doctor_name,
       COUNT(*) AS total_appointments
FROM Doctor d
JOIN Appointment a ON a.doctor_id = d.doctor_id
GROUP BY d.doctor_id, doctor_name
HAVING COUNT(*) >= 2
ORDER BY total_appointments DESC;

-- Q3) Total billed and total collected per department (SUM + JOIN)
SELECT dp.dept_name,
       COUNT(b.bill_id)      AS bills_count,
       SUM(b.total_amount)   AS total_billed,
       SUM(b.paid_amount)    AS total_collected
FROM Bill b
JOIN Admission ad ON ad.admission_id = b.admission_id
JOIN Doctor d     ON d.doctor_id     = ad.doctor_id
JOIN Department dp ON dp.dept_id     = d.dept_id
GROUP BY dp.dept_name
ORDER BY total_billed DESC;

-- Q4) Average, maximum and minimum doctor salary per department (AVG/MAX/MIN)
SELECT dp.dept_name,
       COUNT(d.doctor_id)      AS doctors,
       ROUND(AVG(d.salary),2)  AS avg_salary,
       MAX(d.salary)           AS max_salary,
       MIN(d.salary)           AS min_salary
FROM Department dp
JOIN Doctor d ON d.dept_id = dp.dept_id
GROUP BY dp.dept_name
ORDER BY avg_salary DESC;

-- Q5) Patients who never booked an appointment (LEFT JOIN)
SELECT p.patient_id,
       CONCAT(p.first_name,' ',p.last_name) AS patient_name,
       p.phone
FROM Patient p
LEFT JOIN Appointment a ON a.patient_id = p.patient_id
WHERE a.appointment_id IS NULL;

-- Q6) The 3 most prescribed medicines (COUNT + ORDER BY + LIMIT)
SELECT m.medicine_name,
       m.category,
       SUM(pi.quantity) AS total_quantity,
       COUNT(*)         AS times_prescribed
FROM PrescriptionItem pi
JOIN Medicine m ON m.medicine_id = pi.medicine_id
GROUP BY m.medicine_id, m.medicine_name, m.category
ORDER BY total_quantity DESC
LIMIT 3;

-- Q7) Outstanding money per patient (SUM + HAVING)
SELECT CONCAT(p.first_name,' ',p.last_name) AS patient_name,
       SUM(b.total_amount) AS total_bill,
       SUM(b.paid_amount)  AS total_paid,
       SUM(b.total_amount - b.paid_amount) AS remaining
FROM Bill b
JOIN Patient p ON p.patient_id = b.patient_id
GROUP BY p.patient_id, patient_name
HAVING remaining > 0
ORDER BY remaining DESC;

-- Q8) Doctors earning more than the average salary (subquery)
SELECT CONCAT(first_name,' ',last_name) AS doctor_name,
       salary
FROM Doctor
WHERE salary > (SELECT AVG(salary) FROM Doctor)
ORDER BY salary DESC;

-- Q9) Admissions with room details and length of stay (DATEDIFF)
SELECT CONCAT(p.first_name,' ',p.last_name) AS patient_name,
       r.room_number,
       r.room_type,
       ad.admission_date,
       ad.discharge_date,
       DATEDIFF(COALESCE(ad.discharge_date, CURDATE()), ad.admission_date) AS days_stayed,
       ad.diagnosis
FROM Admission ad
JOIN Patient p ON p.patient_id = ad.patient_id
JOIN Room r    ON r.room_id    = ad.room_id
ORDER BY days_stayed DESC;

-- Q10) Number of patients per blood type (GROUP BY + COUNT)
SELECT blood_type,
       COUNT(*) AS patients
FROM Patient
GROUP BY blood_type
ORDER BY patients DESC;

-- Q11) Full prescription details (3 tables joined)
SELECT pr.prescription_id,
       CONCAT(p.first_name,' ',p.last_name) AS patient_name,
       CONCAT(d.first_name,' ',d.last_name) AS doctor_name,
       m.medicine_name,
       pi.dosage,
       pi.quantity,
       pr.presc_date
FROM Prescription pr
JOIN Patient p          ON p.patient_id  = pr.patient_id
JOIN Doctor d           ON d.doctor_id   = pr.doctor_id
JOIN PrescriptionItem pi ON pi.prescription_id = pr.prescription_id
JOIN Medicine m         ON m.medicine_id = pi.medicine_id
ORDER BY pr.prescription_id, m.medicine_name;

-- Q12) Number of rows in every table (proof that every table has 30 rows)
SELECT 'Specialty'        AS table_name, COUNT(*) AS rows_count FROM Specialty
UNION ALL SELECT 'Department',       COUNT(*) FROM Department
UNION ALL SELECT 'Doctor',           COUNT(*) FROM Doctor
UNION ALL SELECT 'Patient',          COUNT(*) FROM Patient
UNION ALL SELECT 'Room',             COUNT(*) FROM Room
UNION ALL SELECT 'Appointment',      COUNT(*) FROM Appointment
UNION ALL SELECT 'Admission',        COUNT(*) FROM Admission
UNION ALL SELECT 'Medicine',         COUNT(*) FROM Medicine
UNION ALL SELECT 'Prescription',     COUNT(*) FROM Prescription
UNION ALL SELECT 'PrescriptionItem', COUNT(*) FROM PrescriptionItem
UNION ALL SELECT 'Bill',             COUNT(*) FROM Bill;

-- Q13) Medicines that expire before the end of this year (date function)
SELECT medicine_name, category, stock_qty, expiry_date
FROM Medicine
WHERE expiry_date < '2027-01-01'
ORDER BY expiry_date;

-- ============================================================
-- STEP 5 : Functions and Stored Procedures
-- ============================================================

DELIMITER $$

-- Function 1: returns the age of a patient in years
CREATE FUNCTION fn_PatientAge (p_patient_id INT)
RETURNS INT
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_age INT;
    SELECT TIMESTAMPDIFF(YEAR, birth_date, CURDATE())
      INTO v_age
      FROM Patient
     WHERE patient_id = p_patient_id;
    RETURN v_age;
END$$

-- Function 2: returns the remaining amount on a bill
CREATE FUNCTION fn_RemainingAmount (p_bill_id INT)
RETURNS DECIMAL(10,2)
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE v_remaining DECIMAL(10,2);
    SELECT (total_amount - paid_amount)
      INTO v_remaining
      FROM Bill
     WHERE bill_id = p_bill_id;
    RETURN v_remaining;
END$$

-- Procedure 1: prints the bill summary of one patient
CREATE PROCEDURE sp_PatientBillSummary (IN p_patient_id INT)
BEGIN
    SELECT CONCAT(p.first_name,' ',p.last_name) AS patient_name,
           COUNT(b.bill_id)                     AS bills,
           SUM(b.total_amount)                  AS total_bill,
           SUM(b.paid_amount)                   AS total_paid,
           SUM(b.total_amount - b.paid_amount)  AS remaining
      FROM Patient p
      LEFT JOIN Bill b ON b.patient_id = p.patient_id
     WHERE p.patient_id = p_patient_id
     GROUP BY p.patient_id, patient_name;
END$$

-- Procedure 2: lists all doctors of a department with their appointment count
CREATE PROCEDURE sp_DoctorsByDepartment (IN p_dept_id INT)
BEGIN
    SELECT CONCAT(d.first_name,' ',d.last_name) AS doctor_name,
           d.salary,
           COUNT(a.appointment_id)              AS appointments
      FROM Doctor d
      LEFT JOIN Appointment a ON a.doctor_id = d.doctor_id
     WHERE d.dept_id = p_dept_id
     GROUP BY d.doctor_id, doctor_name, d.salary
     ORDER BY appointments DESC;
END$$

DELIMITER ;

-- Using the function and the procedures
SELECT patient_id,
       CONCAT(first_name,' ',last_name) AS patient_name,
       birth_date,
       fn_PatientAge(patient_id)        AS age
FROM Patient
ORDER BY age DESC
LIMIT 10;

CALL sp_PatientBillSummary(1);
CALL sp_DoctorsByDepartment(1);

SELECT bill_id, total_amount, paid_amount, fn_RemainingAmount(bill_id) AS remaining
FROM Bill
WHERE fn_RemainingAmount(bill_id) > 0
ORDER BY remaining DESC;
