import type { BuilderComponent, MUIComponentType } from '../types';
import { getComponentDefinition } from './componentDefinitions';

interface GeneratedCode {
  tsx: string;
  jsx: string;
  appCode: {
    tsx: string;
    jsx: string;
  };
}

interface ImportMap {
  [key: string]: Set<string>;
}

const selfClosingComponents: MUIComponentType[] = [
  'TextField',
  'Checkbox',
  'Switch',
  'Slider',
  'Avatar',
  'Chip',
  'Divider',
  'IconButton',
  'LinearProgress',
  'CircularProgress',
  'Skeleton',
  'Rating',
  'Radio',
];

const formatPropValue = (key: string, value: unknown): string => {
  if (value === undefined || value === null) return '';

  if (typeof value === 'string') {
    return `${key}="${value}"`;
  }

  if (typeof value === 'boolean') {
    return value ? key : '';
  }

  if (typeof value === 'number') {
    return `${key}={${value}}`;
  }

  if (typeof value === 'object') {
    return `${key}={${JSON.stringify(value)}}`;
  }

  return `${key}={${JSON.stringify(value)}}`;
};

const generatePropsString = (props: Record<string, unknown>, excludeKeys: string[] = []): string => {
  const propsArray: string[] = [];

  for (const [key, value] of Object.entries(props)) {
    if (excludeKeys.includes(key)) continue;
    if (value === undefined || value === null) continue;
    if (key === 'children') continue;
    // Skip customStyles - these will be merged into sx
    if (key === 'customStyles') continue;

    const formatted = formatPropValue(key, value);
    if (formatted) {
      propsArray.push(formatted);
    }
  }

  // Handle customStyles by merging into sx
  if (props.customStyles && typeof props.customStyles === 'object') {
    const customStyles = props.customStyles as Record<string, unknown>;
    const existingSx = props.sx as Record<string, unknown> | undefined;
    const mergedSx = { ...customStyles, ...(existingSx || {}) };

    // Filter out empty values
    const filteredSx: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(mergedSx)) {
      if (v !== undefined && v !== null && v !== '') {
        filteredSx[k] = v;
      }
    }

    if (Object.keys(filteredSx).length > 0) {
      propsArray.push(`sx={${JSON.stringify(filteredSx)}}`);
    }
  }

  return propsArray.join(' ');
};

const collectImports = (components: BuilderComponent[]): ImportMap => {
  const imports: ImportMap = {
    '@mui/material': new Set<string>(),
    '@mui/icons-material': new Set<string>(),
  };

  const traverse = (comps: BuilderComponent[]) => {
    for (const comp of comps) {
      imports['@mui/material'].add(comp.type);

      // Add special imports for certain components
      if (comp.type === 'Select') {
        imports['@mui/material'].add('MenuItem');
        imports['@mui/material'].add('FormControl');
        imports['@mui/material'].add('InputLabel');
      }
      if (comp.type === 'Table') {
        imports['@mui/material'].add('TableBody');
        imports['@mui/material'].add('TableCell');
        imports['@mui/material'].add('TableHead');
        imports['@mui/material'].add('TableRow');
      }
      if (comp.type === 'AppBar') {
        imports['@mui/material'].add('Toolbar');
        imports['@mui/material'].add('Typography');
        imports['@mui/material'].add('IconButton');
      }
      if (comp.type === 'List') {
        imports['@mui/material'].add('ListItemText');
      }
      if (comp.type === 'Checkbox' || comp.type === 'Switch' || comp.type === 'Radio') {
        imports['@mui/material'].add('FormControlLabel');
      }
      if (comp.type === 'RadioGroup') {
        imports['@mui/material'].add('FormControlLabel');
        imports['@mui/material'].add('Radio');
      }
      if (comp.type === 'Alert') {
        imports['@mui/material'].add('AlertTitle');
      }
      if (comp.type === 'Accordion') {
        imports['@mui/material'].add('AccordionSummary');
        imports['@mui/material'].add('AccordionDetails');
        imports['@mui/material'].add('Typography');
        imports['@mui/icons-material'].add('ExpandMore as ExpandMoreIcon');
      }
      if (comp.type === 'Breadcrumbs') {
        imports['@mui/material'].add('Link');
        imports['@mui/material'].add('Typography');
      }
      if (comp.type === 'Badge') {
        imports['@mui/material'].add('Avatar');
      }
      // GridItem is now rendered as Box
      if (comp.type === 'GridItem') {
        imports['@mui/material'].add('Box');
      }

      if (comp.children.length > 0) {
        traverse(comp.children);
      }
    }
  };

  traverse(components);
  return imports;
};

const generateImportsString = (imports: ImportMap): string => {
  const lines: string[] = [];

  for (const [module, items] of Object.entries(imports)) {
    if (items.size > 0) {
      const sortedItems = Array.from(items).sort();
      lines.push(`import { ${sortedItems.join(', ')} } from '${module}';`);
    }
  }

  return lines.join('\n');
};

const generateComponentJSX = (component: BuilderComponent, indent: number = 2): string => {
  const spaces = ' '.repeat(indent);
  const definition = getComponentDefinition(component.type);
  const props = generatePropsString(component.props);
  const propsStr = props ? ` ${props}` : '';

  const isSelfClosing = selfClosingComponents.includes(component.type) && component.children.length === 0;

  // Handle special cases
  if (component.type === 'Select') {
    return `${spaces}<FormControl${component.props.fullWidth ? ' fullWidth' : ''}${component.props.size ? ` size="${component.props.size}"` : ''}>
${spaces}  <InputLabel>${component.props.label || 'Select'}</InputLabel>
${spaces}  <Select${propsStr} label="${component.props.label || 'Select'}">
${spaces}    <MenuItem value="option1">Option 1</MenuItem>
${spaces}    <MenuItem value="option2">Option 2</MenuItem>
${spaces}    <MenuItem value="option3">Option 3</MenuItem>
${spaces}  </Select>
${spaces}</FormControl>`;
  }

  if (component.type === 'Table') {
    return `${spaces}<Table${propsStr}>
${spaces}  <TableHead>
${spaces}    <TableRow>
${spaces}      <TableCell>Column 1</TableCell>
${spaces}      <TableCell>Column 2</TableCell>
${spaces}      <TableCell>Column 3</TableCell>
${spaces}    </TableRow>
${spaces}  </TableHead>
${spaces}  <TableBody>
${spaces}    <TableRow>
${spaces}      <TableCell>Data 1</TableCell>
${spaces}      <TableCell>Data 2</TableCell>
${spaces}      <TableCell>Data 3</TableCell>
${spaces}    </TableRow>
${spaces}  </TableBody>
${spaces}</Table>`;
  }

  if (component.type === 'Tabs') {
    return `${spaces}<Tabs${propsStr}>
${spaces}  <Tab label="Tab 1" />
${spaces}  <Tab label="Tab 2" />
${spaces}  <Tab label="Tab 3" />
${spaces}</Tabs>`;
  }

  if (component.type === 'AppBar') {
    const childrenJSX = component.children.length > 0
      ? component.children.map(child => generateComponentJSX(child, indent + 4)).join('\n')
      : '';
    return `${spaces}<AppBar${propsStr}>
${spaces}  <Toolbar>
${spaces}    <Typography variant="h6" sx={{ flexGrow: 1 }}>
${spaces}      App Bar
${spaces}    </Typography>
${childrenJSX ? `${childrenJSX}\n` : ''}${spaces}  </Toolbar>
${spaces}</AppBar>`;
  }

  // Checkbox with FormControlLabel
  if (component.type === 'Checkbox') {
    return `${spaces}<FormControlLabel
${spaces}  control={<Checkbox${propsStr} />}
${spaces}  label="${component.props.label || 'Checkbox'}"
${spaces}/>`;
  }

  // Switch with FormControlLabel
  if (component.type === 'Switch') {
    return `${spaces}<FormControlLabel
${spaces}  control={<Switch${propsStr} />}
${spaces}  label="${component.props.label || 'Switch'}"
${spaces}/>`;
  }

  // Radio with FormControlLabel
  if (component.type === 'Radio') {
    return `${spaces}<FormControlLabel
${spaces}  control={<Radio${propsStr} />}
${spaces}  label="${component.props.label || 'Radio'}"
${spaces}  value="${component.props.value || 'option'}"
${spaces}/>`;
  }

  // RadioGroup
  if (component.type === 'RadioGroup') {
    const childrenJSX = component.children.length > 0
      ? component.children.map(child => generateComponentJSX(child, indent + 2)).join('\n')
      : `${spaces}  <FormControlLabel value="option1" control={<Radio />} label="Option 1" />\n${spaces}  <FormControlLabel value="option2" control={<Radio />} label="Option 2" />`;
    return `${spaces}<RadioGroup${propsStr}>
${childrenJSX}
${spaces}</RadioGroup>`;
  }

  // Alert with AlertTitle
  if (component.type === 'Alert') {
    const title = component.props.title as string | undefined;
    const alertContent = (component.props.children as string) || 'Alert message';
    return `${spaces}<Alert${propsStr}>${title ? `\n${spaces}  <AlertTitle>${title}</AlertTitle>` : ''}
${spaces}  ${alertContent}
${spaces}</Alert>`;
  }

  // Accordion with Summary and Details
  if (component.type === 'Accordion') {
    const childrenJSX = component.children.length > 0
      ? component.children.map(child => generateComponentJSX(child, indent + 2)).join('\n')
      : `${spaces}  <AccordionSummary expandIcon={<ExpandMoreIcon />}>\n${spaces}    <Typography>Accordion Header</Typography>\n${spaces}  </AccordionSummary>\n${spaces}  <AccordionDetails>\n${spaces}    <Typography>Accordion content</Typography>\n${spaces}  </AccordionDetails>`;
    return `${spaces}<Accordion${propsStr}>
${childrenJSX}
${spaces}</Accordion>`;
  }

  // Breadcrumbs
  if (component.type === 'Breadcrumbs') {
    const childrenJSX = component.children.length > 0
      ? component.children.map(child => generateComponentJSX(child, indent + 2)).join('\n')
      : `${spaces}  <Link href="#">Home</Link>\n${spaces}  <Link href="#">Category</Link>\n${spaces}  <Typography>Current</Typography>`;
    return `${spaces}<Breadcrumbs${propsStr}>
${childrenJSX}
${spaces}</Breadcrumbs>`;
  }

  // Badge
  if (component.type === 'Badge') {
    const childrenJSX = component.children.length > 0
      ? component.children.map(child => generateComponentJSX(child, indent + 2)).join('\n')
      : `${spaces}  <Avatar>B</Avatar>`;
    return `${spaces}<Badge${propsStr}>
${childrenJSX}
${spaces}</Badge>`;
  }

  // GridItem rendered as Box
  if (component.type === 'GridItem') {
    const childrenJSX = component.children.length > 0
      ? component.children.map(child => generateComponentJSX(child, indent + 2)).join('\n')
      : '';
    const xs = component.props.xs as number | undefined;
    const sxProp = xs ? ` sx={{ gridColumn: 'span ${xs}' }}` : '';
    return childrenJSX
      ? `${spaces}<Box${sxProp}>
${childrenJSX}
${spaces}</Box>`
      : `${spaces}<Box${sxProp} />`;
  }

  // ListItem with ListItemText
  if (component.type === 'ListItem') {
    const primary = (component.props.primaryText as string) || 'List Item';
    const secondary = component.props.secondaryText as string | undefined;
    return `${spaces}<ListItem${propsStr}>
${spaces}  <ListItemText primary="${primary}"${secondary ? ` secondary="${secondary}"` : ''} />
${spaces}</ListItem>`;
  }

  // Handle text content for Typography, Button, etc.
  const textContent = component.props.children as string | undefined;

  if (isSelfClosing && !textContent) {
    return `${spaces}<${component.type}${propsStr} />`;
  }

  // Handle components with children
  if (definition?.canHaveChildren && component.children.length > 0) {
    const childrenJSX = component.children
      .map(child => generateComponentJSX(child, indent + 2))
      .join('\n');
    return `${spaces}<${component.type}${propsStr}>
${childrenJSX}
${spaces}</${component.type}>`;
  }

  // Handle text content
  if (textContent) {
    return `${spaces}<${component.type}${propsStr}>${textContent}</${component.type}>`;
  }

  return `${spaces}<${component.type}${propsStr} />`;
};

const toPascalCase = (str: string): string => {
  return str
    .replace(/[^a-zA-Z0-9]/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
};

const generateComponentName = (component: BuilderComponent): string => {
  const baseName = component.type;
  const childText = component.props.children as string | undefined;

  if (childText && typeof childText === 'string') {
    const sanitized = toPascalCase(childText.slice(0, 20));
    if (sanitized) {
      return `${sanitized}${baseName}`;
    }
  }

  return `${baseName}Component`;
};

export const generateCode = (components: BuilderComponent[]): GeneratedCode => {
  if (components.length === 0) {
    return {
      tsx: '// No components to generate\n// Drag components to the canvas to start building',
      jsx: '// No components to generate\n// Drag components to the canvas to start building',
      appCode: {
        tsx: '',
        jsx: '',
      },
    };
  }

  const imports = collectImports(components);
  const importsString = generateImportsString(imports);

  // Generate individual component files
  const componentCodes: { tsx: string; jsx: string; name: string }[] = [];

  components.forEach((component, index) => {
    const componentName = generateComponentName(component) + (index > 0 ? index : '');
    const jsx = generateComponentJSX(component, 4);

    const tsxCode = `${generateImportsString(collectImports([component]))}

interface ${componentName}Props {
  // Add custom props here
}

export default function ${componentName}(props: ${componentName}Props) {
  return (
${jsx}
  );
}
`;

    const jsxCode = `${generateImportsString(collectImports([component]))}

export default function ${componentName}(props) {
  return (
${jsx}
  );
}
`;

    componentCodes.push({ tsx: tsxCode, jsx: jsxCode, name: componentName });
  });

  // Generate App file
  const allComponentsJSX = components
    .map(comp => generateComponentJSX(comp, 6))
    .join('\n');

  const appTsx = `${importsString}
import { ThemeProvider, createTheme, CssBaseline, Box } from '@mui/material';

const theme = createTheme();

interface AppProps {
  // Add custom props here
}

export default function App(props: AppProps) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ p: 2 }}>
${allComponentsJSX}
      </Box>
    </ThemeProvider>
  );
}
`;

  const appJsx = `${importsString}
import { ThemeProvider, createTheme, CssBaseline, Box } from '@mui/material';

const theme = createTheme();

export default function App(props) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ p: 2 }}>
${allComponentsJSX}
      </Box>
    </ThemeProvider>
  );
}
`;

  // Combine all component codes for display
  const allTsx = componentCodes.map(c => `// === ${c.name}.tsx ===\n${c.tsx}`).join('\n\n');
  const allJsx = componentCodes.map(c => `// === ${c.name}.jsx ===\n${c.jsx}`).join('\n\n');

  return {
    tsx: allTsx,
    jsx: allJsx,
    appCode: {
      tsx: appTsx,
      jsx: appJsx,
    },
  };
};

export const generateProjectStructure = (components: BuilderComponent[]): string => {
  if (components.length === 0) {
    return '// No project structure to generate';
  }

  const componentNames = components.map((comp, index) => {
    return generateComponentName(comp) + (index > 0 ? index : '');
  });

  return `
Project Structure:
==================

my-react-app/
├── public/
│   └── index.html
├── src/
│   ├── components/
${componentNames.map(name => `│   │   └── ${name}.tsx`).join('\n')}
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── package.json
├── tsconfig.json
└── vite.config.ts

Dependencies:
=============
- react
- react-dom
- @mui/material
- @emotion/react
- @emotion/styled
`;
};
