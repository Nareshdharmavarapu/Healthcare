import React, { useState } from 'react';

export default function TechnicianPage({ token }) {
  const [form, setForm] = useState({
    patient_name: '',
    patient_id: '',
    scan_type: 'RGB',
    region: 'Frontal',
    image: null,
  });
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    if (name === 'image') {
      setForm({ ...form, image: files[0] });
    } else {
      setForm({ ...form, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    const data = new FormData();
    data.append('patient_name', form.patient_name);
    data.append('patient_id', form.patient_id);
    data.append('scan_type', form.scan_type);
    data.append('region', form.region);
    data.append('image', form.image);

    try {
      const res = await fetch('http://localhost:4000/upload-scan', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token },
        body: data,
      });

      const result = await res.json();
      if (res.ok) {
        setMessage('Upload successful!');
        setForm({
          patient_name: '',
          patient_id: '',
          scan_type: 'RGB',
          region: 'Frontal',
          image: null,
        });
      } else {
        setMessage(result.message || 'Upload failed');
      }
    } catch {
      setMessage('Network error');
    }
  };

  return (
    <div style={{ maxWidth: 500, margin: 'auto', marginTop: 40 }}>
      <h2>Technician - Upload Scan</h2>
      <form onSubmit={handleSubmit}>
        <input
          name="patient_name"
          placeholder="Patient Name"
          value={form.patient_name}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: 10, padding: 8 }}
        />
        <input
          name="patient_id"
          placeholder="Patient ID"
          value={form.patient_id}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: 10, padding: 8 }}
        />
        <select
          name="scan_type"
          value={form.scan_type}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: 10, padding: 8 }}
        >
          <option value="RGB">RGB</option>
        </select>
        <select
          name="region"
          value={form.region}
          onChange={handleChange}
          required
          style={{ width: '100%', marginBottom: 10, padding: 8 }}
        >
          <option value="Frontal">Frontal</option>
          <option value="Upper Arch">Upper Arch</option>
          <option value="Lower Arch">Lower Arch</option>
        </select>
        <input
          type="file"
          name="image"
          accept="image/png, image/jpeg"
          onChange={handleChange}
          required
          style={{ marginBottom: 10 }}
        />
        <button type="submit" style={{ width: '100%', padding: 10 }}>Upload</button>
      </form>
      {message && <p style={{ marginTop: 10 }}>{message}</p>}
    </div>
  );
}

