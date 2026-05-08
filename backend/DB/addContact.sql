-- DELIMITER $$

-- CREATE PROCEDURE add_contact(
--     IN p_userId INT,
--     IN p_contact_userId INT,
--     IN p_contact_name VARCHAR(100)
-- )
-- proc: BEGIN
--     -- default
--     DECLARE o_status INT DEFAULT 0;
--     DECLARE o_message VARCHAR(256) DEFAULT "";

--     -- cannot add yourself
--     IF p_userId = p_contact_userId THEN
--         SET o_status = 400;
--         SET o_message = 'Cannot add yourself';
--         LEAVE proc;
--     END IF;

--     -- contact name validation
--     IF p_contact_name IS NULL OR CHAR_LENGTH(p_contact_name) < 1 THEN
--         SET o_status = 400;
--         SET o_message = 'Contact name required';
--         LEAVE proc;
--     END IF;

--     -- duplicate check
--     IF EXISTS (
--         SELECT 1
--         FROM user_contacts
--         WHERE userId = p_userId
--           AND contact_userId = p_contact_userId
--     ) THEN
--         SET o_status = 400;
--         SET o_message = 'Already in contacts';
--         LEAVE proc;
--     END IF;

--     -- insert
--     INSERT INTO user_contacts (userId, contact_userId, contact_name)
--     VALUES (p_userId, p_contact_userId, p_contact_name);

--     SET o_status = 200;
--     SET o_message = 'Contact added';
--     
--     SELECT o_status AS status, o_message AS message;
-- END proc $$

-- DELIMITER ;
DELIMITER $$

CREATE PROCEDURE add_contact(
    IN p_userId INT,
    IN p_contact_userId INT,
    IN p_contact_name VARCHAR(100)
)
proc: BEGIN
    DECLARE o_status INT DEFAULT 0;
    DECLARE o_message VARCHAR(256) DEFAULT '';

    -- cannot add yourself
    IF p_userId = p_contact_userId THEN
        SET o_status = 400;
        SET o_message = 'Cannot add yourself';
        SELECT o_status AS status, o_message AS message;
        LEAVE proc;
    END IF;

    -- contact name validation
    IF p_contact_name IS NULL OR CHAR_LENGTH(p_contact_name) < 1 THEN
        SET o_status = 400;
        SET o_message = 'Contact name required';
        SELECT o_status AS status, o_message AS message;
        LEAVE proc;
    END IF;

    -- duplicate check
    IF EXISTS (
        SELECT 1
        FROM user_contacts
        WHERE userId = p_userId
          AND contact_userId = p_contact_userId
    ) THEN
        SET o_status = 400;
        SET o_message = 'Already in contacts';
        SELECT o_status AS status, o_message AS message;
        LEAVE proc;
    END IF;

    -- insert
    INSERT INTO user_contacts (userId, contact_userId, contact_name)
    VALUES (p_userId, p_contact_userId, p_contact_name);

    SET o_status = 200;
    SET o_message = 'Contact added';
    SELECT o_status AS status, o_message AS message;

END $$

DELIMITER ;



