import { useState, useMemo } from 'react';
import Editor from '@monaco-editor/react';
import {
  Box,
  Typography,
  ToggleButtonGroup,
  ToggleButton,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  ContentCopy as CopyIcon,
  Download as DownloadIcon,
} from '@mui/icons-material';
import { useBuilderStore } from '../../store/useBuilderStore';
import { generateCode, generateProjectStructure } from '../../utils/codeGenerator';

export function CodePreview() {
  const { components, codeFormat, setCodeFormat } = useBuilderStore();
  const [activeTab, setActiveTab] = useState(0);
  const [copySuccess, setCopySuccess] = useState(false);

  const generatedCode = useMemo(() => generateCode(components), [components]);
  const projectStructure = useMemo(() => generateProjectStructure(components), [components]);

  const handleFormatChange = (
    _event: React.MouseEvent<HTMLElement>,
    newFormat: 'tsx' | 'jsx' | null
  ) => {
    if (newFormat) {
      setCodeFormat(newFormat);
    }
  };

  const getCurrentCode = (): string => {
    switch (activeTab) {
      case 0: // Components
        return codeFormat === 'tsx' ? generatedCode.tsx : generatedCode.jsx;
      case 1: // App
        return codeFormat === 'tsx' ? generatedCode.appCode.tsx : generatedCode.appCode.jsx;
      case 2: // Structure
        return projectStructure;
      default:
        return '';
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getCurrentCode());
      setCopySuccess(true);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleDownload = () => {
    const code = getCurrentCode();
    const fileExtension = activeTab === 2 ? 'txt' : codeFormat;
    const fileName = activeTab === 0 ? `components.${fileExtension}` :
                     activeTab === 1 ? `App.${fileExtension}` :
                     'project-structure.txt';

    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          p: 1,
          borderBottom: 1,
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="subtitle1" fontWeight="medium">
          Code Preview
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ToggleButtonGroup
            value={codeFormat}
            exclusive
            onChange={handleFormatChange}
            size="small"
          >
            <ToggleButton value="tsx">TSX</ToggleButton>
            <ToggleButton value="jsx">JSX</ToggleButton>
          </ToggleButtonGroup>

          <Tooltip title="Copy to clipboard">
            <IconButton size="small" onClick={handleCopy}>
              <CopyIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Download file">
            <IconButton size="small" onClick={handleDownload}>
              <DownloadIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      <Tabs
        value={activeTab}
        onChange={(_, newValue) => setActiveTab(newValue)}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab label="Components" />
        <Tab label="App.tsx" />
        <Tab label="Structure" />
      </Tabs>

      <Box sx={{ flex: 1, minHeight: 0 }}>
        <Editor
          height="100%"
          language={activeTab === 2 ? 'plaintext' : 'typescript'}
          theme="vs-dark"
          value={getCurrentCode()}
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontSize: 13,
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: 'on',
            folding: true,
            tabSize: 2,
          }}
        />
      </Box>

      <Snackbar
        open={copySuccess}
        autoHideDuration={2000}
        onClose={() => setCopySuccess(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" onClose={() => setCopySuccess(false)}>
          Code copied to clipboard!
        </Alert>
      </Snackbar>
    </Box>
  );
}
