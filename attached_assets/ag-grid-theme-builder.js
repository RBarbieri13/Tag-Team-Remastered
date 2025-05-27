import { themeQuartz, iconSetQuartzLight } from 'ag-grid-community';

// to use myTheme in an application, pass it to the theme grid option
const myTheme = themeQuartz
	.withPart(iconSetQuartzLight)
	.withParams({
        accentColor: "#6795FF",
        backgroundColor: "#ffffff",
        borderColor: "#00000087",
        browserColorScheme: "light",
        cellFontFamily: {
            googleFont: "Open Sans"
        },
        cellHorizontalPadding: 19,
        columnBorder: true,
        fontFamily: {
            googleFont: "Open Sans"
        },
        fontSize: 16,
        foregroundColor: "#000000",
        headerBackgroundColor: "#0A0A0DD1",
        headerColumnBorder: true,
        headerColumnResizeHandleColor: "#FFFFFF",
        headerFontSize: 18,
        headerFontWeight: 600,
        headerHeight: 39,
        headerTextColor: "#FFFFFF",
        iconSize: 17,
        oddRowBackgroundColor: "#D6DCE9",
        rowBorder: false,
        sidePanelBorder: true,
        spacing: 8,
        wrapperBorder: false,
        wrapperBorderRadius: 0
    });
