# Electronics

The proposed controller uses an ESP32, three limit switches and an MPU-6050 IMU. A TB6612FNG drives the wheel motor, an MG996R servo sets tilt and a DRV8871 drives the spring winding motor.

The simulation models actuator behavior and ideal orientation feedback. It does not simulate the electrical circuit.

The current schematic export is pending. The intended filenames are `boing-schematic.pdf` for the vector drawing, `boing-schematic.png` for a preview and `easyeda/` for editable design files.

Before building, confirm the wheel motor voltage variant, fuse rating, driver current limits and the final sensor wiring.
