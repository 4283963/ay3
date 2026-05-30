INSERT IGNORE INTO racks (name, total_units, power_capacity) VALUES
('A01', 42, 8000), ('A02', 42, 8000), ('A03', 42, 8000), ('A04', 42, 8000),
('B01', 42, 8000), ('B02', 42, 8000), ('B03', 42, 8000), ('B04', 42, 8000);

INSERT IGNORE INTO servers (name, model, unit_size, power_watts, heat_watts, rack_id, start_unit) VALUES
('SRV-001', 'Dell R750', 2, 800, 680, 1, 1),
('SRV-002', 'Dell R750', 2, 800, 680, 1, 3),
('SRV-003', 'HP DL380', 2, 650, 550, 2, 1),
('SRV-004', 'HP DL380', 2, 650, 550, 2, 3),
('SRV-005', 'Dell R940', 4, 1500, 1275, 3, 1),
('SRV-006', 'Lenovo SR650', 2, 700, 595, 4, 1),
('SRV-007', 'Lenovo SR650', 2, 700, 595, 4, 3),
('SRV-008', 'Dell R750', 2, 800, 680, 5, 1),
('SRV-009', 'HP DL580', 4, 1800, 1530, 6, 1),
('SRV-010', 'Dell R640', 2, 600, 510, 6, 5);

INSERT IGNORE INTO servers (name, model, unit_size, power_watts, heat_watts, rack_id, start_unit) VALUES
('SRV-011', 'Dell R750', 2, 800, 680, NULL, NULL),
('SRV-012', 'HP DL380', 2, 650, 550, NULL, NULL),
('SRV-013', 'Dell R940', 4, 1500, 1275, NULL, NULL),
('SRV-014', 'Lenovo SR650', 2, 700, 595, NULL, NULL),
('SRV-015', 'Dell R750', 2, 800, 680, NULL, NULL),
('SRV-016', 'HP DL580', 4, 1800, 1530, NULL, NULL),
('SRV-017', 'Dell R640', 2, 600, 510, NULL, NULL),
('SRV-018', 'Dell R640', 2, 600, 510, NULL, NULL);
