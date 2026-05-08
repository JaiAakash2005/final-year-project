use chat_procedure;
DELIMITER $$

CREATE PROCEDURE sp_verify_user (
    IN p_mobile_number VARCHAR(20),
    IN p_country_code VARCHAR(5),
    IN p_otp INT,
	IN p_encrypted_mobile TEXT,
    IN p_hash_mobile VARCHAR(256)
)
BEGIN
    DECLARE v_user_id INT DEFAULT NULL;
    DECLARE o_status INT DEFAULT NULL;
    DECLARE o_user_id INT DEFAULT NULL;

    IF NOT EXISTS (
        SELECT 1
        FROM temp_table
        WHERE mobile_number = p_mobile_number
          AND otp = p_otp
          AND otp_expiry > NOW()
    ) THEN
        SET o_status = 0; -- Invalid or expired OTP
        SET o_user_id = NULL;
    ELSE
        -- 2. Check if user exists
        SELECT userId
        INTO v_user_id
        FROM users
        WHERE mobile_hash=p_hash_mobile
        LIMIT 1;

        -- 3. If not exists, insert user
        IF v_user_id IS NULL THEN
            INSERT INTO users (country_code,mobile_no,mobile_hash)
            VALUES (p_country_code,p_encrypted_mobile,p_hash_mobile);

            SET v_user_id = LAST_INSERT_ID();
            -- generate guid
        END IF;

        -- 4. Delete OTP after successful verification
        DELETE FROM temp_table
        WHERE mobile_number = p_mobile_number;

        SET o_user_id = v_user_id;
        SET o_status = 1; -- Success
    END IF;
    SELECT o_user_id AS userId, o_status AS status;
END$$

DELIMITER ;


