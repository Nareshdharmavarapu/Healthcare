import React, { useEffect, useState } from 'react';

export default function DentistPage({ token }) {
  const [scans, setScans] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchScans = async () => {
      try {
        const res = await fetch('http://localhost:4000/scans', {
          headers: {
            Authorization: 'Bearer ' + token,
          },
        });

        if (!res.ok) {
          const err = await res.json();
          setMessage(err.message || 'Failed to fetch scans');
          return;
        }

        const data = await res.json();
        setScans(data);
      } catch (err) {
        console.error(err);
        setMessage('Network error');
      }
    };

    fetchScans();
  }, [token]);

  return (
    <div style={{ maxWidth: 800, margin: 'auto', marginTop: 40 }}>
      <h2>Dentist - View Scans</h2>
      {message && <p style={{ color: 'red' }}>{message}</p>}

      {scans.length === 0 && <p>No scans found.</p>}

      {scans.map((scan) => (
        <div
          key={scan.id}
          style={{
            border: '1px solid #ccc',
            borderRadius: 8,
            padding: 16,
            marginBottom: 20,
            boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
          }}
        >
          <p><strong>Patient Name:</strong> {scan.patient_name}</p>
          <p><strong>Patient ID:</strong> {scan.patient_id}</p>
          <p><strong>Scan Type:</strong> {scan.scan_type}</p>
          <p><strong>Region:</strong> {scan.region}</p>
          <p><strong>Upload Date:</strong> {new Date(scan.upload_date).toLocaleString()}</p>
          <img
            src={scan.image_url}
            alt="Scan"
            style={{ width: '200px', height: 'auto', marginTop: 10 }}
          />
          <br />
          <button
            style={{
              marginTop: 10,
              padding: '8px 16px',
              backgroundColor: '#007bff',
              color: '#fff',
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer'
            }}
            onClick={() =>
              window.open(`http://localhost:4000/scan/${scan.id}/report`, '_blank')
            }
          >
            Download PDF Report
          </button>
        </div>
      ))}
    </div>
  );
}
