import React, { useState, useRef } from 'react';
import { UploadCloud } from 'lucide-react';
import './components.css';

interface FileUploaderProps {
  onFileSelect: (file: File) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileSelect }) => {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
      // Reset per permettere di riselezionare lo stesso file
      e.target.value = '';
    }
  };

  const handleFile = (file: File) => {
    if (file.name.endsWith('.csv')) {
      onFileSelect(file);
    } else {
      alert('Please upload a valid CSV file.');
    }
  };

  return (
    <div 
      className={`uploader-container ${dragActive ? 'drag-active' : ''}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={(e) => {
        // Evita un doppio evento di click sull'input nativo
        if (e.target !== inputRef.current) {
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        onChange={handleChange}
        className="file-input"
        id="file-upload"
      />
      <UploadCloud className="upload-icon" />
      <div className="upload-text">Upload your Letterboxd CSV</div>
      <div className="upload-subtext">Drag and drop, or click to browse</div>
    </div>
  );
};
