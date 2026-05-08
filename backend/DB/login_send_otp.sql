DELIMITER $$

CREATE PROCEDURE sp_login_send_otp (
    IN p_mobile_number VARCHAR(20)
)
BEGIN
    DECLARE v_now DATETIME DEFAULT NOW();
    DECLARE v_status INT DEFAULT 0;
    DECLARE v_message VARCHAR(255) DEFAULT '';
    DECLARE v_otp VARCHAR(6) DEFAULT NULL;

    -- Validate mobile number
    IF p_mobile_number IS NULL OR p_mobile_number = '' THEN
        SET v_status = 400;
        SET v_message = 'Mobile Number is required';

    ELSEIF p_mobile_number NOT REGEXP '^[0-9]{7,15}$' THEN
        SET v_status = 400;
        SET v_message = 'Invalid Mobile Number';

    ELSE
        SET v_otp = LPAD(FLOOR(RAND() * 1000000), 6, '0');
        DELETE FROM temp_table WHERE mobile_number = p_mobile_number;

        INSERT INTO temp_table (
            mobile_number,
            otp,
            otp_expiry,
            resend_after,
            created_at
        )
        VALUES (
            p_mobile_number,
            v_otp,
            DATE_ADD(v_now, INTERVAL 5 MINUTE),
            DATE_ADD(v_now, INTERVAL 60 SECOND),
            v_now
        );

        SET v_status = 200;
        SET v_message = 'OTP sent successfully';
    END IF;

    SELECT 
        v_status AS status,
        v_message AS message,
        v_otp AS otp;
END$$

DELIMITER ;


