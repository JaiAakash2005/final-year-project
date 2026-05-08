DELIMITER $$

CREATE PROCEDURE sp_send_message (
  IN p_chat_id INT,
  IN p_sender_id INT,
  IN p_receiver_id INT,
  IN p_message TEXT,
  IN p_message_type VARCHAR(20),
  IN p_file_path TEXT,
  IN p_no_forward TINYINT,
  IN p_reply_to INT
)
BEGIN
  DECLARE v_message_id INT;

  -- 1️⃣ Insert message with default status = 'sent'
  INSERT INTO messages (
    chat_id,
    sender_id,
    receiver_id,
    message,
    message_type,
    file_path,
    no_forward,
    reply_to,
    status
  )
  VALUES (
    p_chat_id,
    p_sender_id,
    p_receiver_id,
    p_message,
    p_message_type,
    p_file_path,
    p_no_forward,
    p_reply_to,
    'sent'
  );

  -- 2️⃣ Get inserted message ID
  SET v_message_id = LAST_INSERT_ID();

  -- 3️⃣ Auto-add sender to receiver's contacts
  IF p_sender_id <> p_receiver_id THEN

    IF NOT EXISTS (
      SELECT 1
      FROM user_contacts
      WHERE userId = p_receiver_id
        AND contact_userId = p_sender_id
    ) THEN

      INSERT INTO user_contacts (
        userId,
        contact_userId,
        contact_name,
        created_at
      )
      VALUES (
        p_receiver_id,
        p_sender_id,
        'Unknown',
        NOW()
      );

    END IF;

  END IF;

  -- 4️⃣ Return inserted message id + status
  SELECT v_message_id AS message_id, 'sent' AS status;

END$$

DELIMITER ;


