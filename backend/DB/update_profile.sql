DELIMITER $$

CREATE PROCEDURE UPDATE_PROFILE(
    IN P_NAME VARCHAR(60),
    IN P_GENDER VARCHAR(20),
    IN P_BIO VARCHAR(256),
    IN P_PROFILE_PIC TEXT,
    IN P_userId INT
)
BEGIN
	DECLARE o_message VARCHAR(256) DEFAULT "";
    DECLARE o_status INT DEFAULT 0;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET o_status = 500;
        SET o_message = 'Database error while updating profile';
    END;

    UPDATE users 
    SET 
        name = P_NAME,
        gender = P_GENDER,
        bio = P_BIO,
        profile_pic = P_PROFILE_PIC
    WHERE userId = P_userId;

    IF ROW_COUNT() = 0 THEN
        SET o_status = 404;
        SET o_message = 'User not found';
    ELSE
        SET o_status = 200;
        SET o_message = 'Profile Updated Successfully';
    END IF;
    
    SELECT o_message AS message, o_status AS status;

END $$

DELIMITER ;
