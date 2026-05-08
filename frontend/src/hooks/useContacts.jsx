import { useEffect, useMemo, useState, useCallback } from "react";
import api from "../components/ApiHandler";

export const useContacts = (userId) => {
  const [contacts, setContacts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const fetchContacts = useCallback(async () => {
    if (!userId) return;
    console.log("useContacts userId:", userId);

    try {
      const res = await api.get(`/api/contacts/${userId}`);
      setContacts(res.data);
    } catch (err) {
      console.error("Failed to fetch contacts", err);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    fetchContacts();
  }, [userId]);

  const filteredContacts = useMemo(() => {
    if (!searchTerm) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().startsWith(searchTerm.toLowerCase()) ||
        c.number.startsWith(searchTerm),
    );
  }, [searchTerm, contacts]);

  return {
    contacts,
    setContacts,
    searchTerm,
    setSearchTerm,
    filteredContacts,
    fetchContacts,
  };
};
