
DELIMITER $$

CREATE PROCEDURE sp_resend_otp (
    IN p_mobile_number VARCHAR(20)
)
BEGIN
    DECLARE v_resend_after DATETIME;
    DECLARE v_now DATETIME DEFAULT NOW();
    DECLARE o_status INT DEFAULT 0;
    DECLARE o_message VARCHAR(255) DEFAULT "";
    DECLARE o_otp INT DEFAULT NULL;

    -- Check if OTP request exists
    SELECT resend_after
    INTO v_resend_after
    FROM temp_table
    WHERE mobile_number = p_mobile_number
    LIMIT 1;

    IF v_resend_after IS NULL THEN
        SET o_status = 400;
        SET o_message = 'No OTP request found';
    
    -- Check resend cooldown
    -- ELSEIF v_resend_after > v_now THEN
    --     SET o_status = 429;
    --     SET o_message = 'Please wait before resending OTP';

    ELSE
        -- Generate OTP
        SET o_otp = LPAD(FLOOR(RAND() * 1000000), 6, '0');

        -- Update OTP details
        UPDATE temp_table
        SET 
            otp = o_otp,
            otp_expiry = DATE_ADD(v_now, INTERVAL 5 MINUTE),
            resend_after = DATE_ADD(v_now, INTERVAL 1 MINUTE)
        WHERE mobile_number = p_mobile_number;

        SET o_status = 200;
        SET o_message = 'OTP resent successfully';
    END IF;
    SELECT o_status as status ,o_message as message,o_otp as otp;
END$$

DELIMITER ;
