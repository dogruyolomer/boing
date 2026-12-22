# Control and power

[Open the full schematic (PDF)](boing-schematic.pdf)

[![ESP32 controller, power rails and motor drivers](boing-schematic.png)](boing-schematic.pdf)

The proposed 3S LiPo supply feeds a 5 V converter for the ESP32 board and a 6 V UBEC for the wheel drive and MG996R servo. The DRV8871 drives the winding motor from the switched battery rail. Three switches report mechanism positions. The MPU-6050 provides acceleration and angular rate for attitude estimation.

This is a design study. Verify the motor voltage variants, fuse rating, driver current limits and sensor connections before building. MuJoCo models the mechanical system only.
