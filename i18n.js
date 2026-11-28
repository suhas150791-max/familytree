/* Kinfolk language support: English (en) and Kannada (kn). */
(function (root) {
  "use strict";

  const LANG_KEY = "kinfolk-lang";

  const REL = {
    en: {
      parent: "parent", child: "child", spouse: "spouse / partner", sibling: "sibling",
      grandparent: "grandparent", grandchild: "grandchild", "aunt / uncle": "aunt or uncle",
      "niece / nephew": "niece or nephew", cousin: "cousin", "other relative": "other relative",
      "parent-in-law": "parent-in-law", "child-in-law": "child-in-law", "sibling-in-law": "sibling-in-law"
    },
    kn: {
      parent: "ತಂದೆ/ತಾಯಿ", child: "ಮಗ/ಮಗಳು", spouse: "ಪತಿ/ಪತ್ನಿ", sibling: "ಸಹೋದರ/ಸಹೋದರಿ",
      grandparent: "ಅಜ್ಜ/ಅಜ್ಜಿ", grandchild: "ಮೊಮ್ಮಗ/ಮೊಮ್ಮಗಳು", "aunt / uncle": "ಚಿಕ್ಕಪ್ಪ/ಮಾವ/ಅತ್ತೆ/ಚಿಕ್ಕಮ್ಮ",
      "niece / nephew": "ಸೋದರಳಿಯ/ಸೋದರಸೊಸೆ", cousin: "ಸೋದರಸಂಬಂಧಿ", "other relative": "ಇತರ ಸಂಬಂಧಿ",
      "parent-in-law": "ಅತ್ತೆ/ಮಾವ", "child-in-law": "ಅಳಿಯ/ಸೊಸೆ", "sibling-in-law": "ಬಾವ/ಮೈದುನ/ಅತ್ತಿಗೆ/ನಾದಿನಿ"
    }
  };

  const STRINGS = {
    en: {
      docTitle: "Kinfolk — your family, connected",
      brandHome: "Kinfolk home",
      langGroup: "Language",
      saved: "Saved on this device",
      menu: "Export / Import ▾",
      exportExcel: "Export to Excel", exportExcelHint: "Your tree with a step-by-step guide sheet",
      template: "Download Excel template", templateHint: "Blank sheets with an example to follow",
      importExcel: "Import from Excel", importExcelHint: "Replaces the tree with your .xlsx file",
      backup: "Backup (JSON)", backupHint: "Includes photos",
      restore: "Restore backup (JSON)", restoreHint: "Replaces the tree with a backup",
      eyebrow: "YOUR FAMILY, CONNECTED",
      headline: "Every branch has a story.",
      introCopy: "Gather the people, moments, and connections that make your family yours.",
      addPerson: "Add a person",
      workspace: "Family tree workspace",
      treeHeading: "Your family tree",
      countEmpty: "Your family story starts here.",
      countPeople: "{n} people", countPerson: "1 person",
      countConnections: "{n} connections", countConnection: "1 connection",
      viewGroup: "Choose how to show the family", viewTree: "Tree", viewList: "List",
      emptyTitle: "Every family starts with a story",
      emptyCopy: "Add someone to begin your tree. You can connect relatives and add photos, birthdays, and notes anytime.",
      addFirst: "Add the first person",
      privacy: "Your family details stay in this browser.",
      clearTree: "Clear this tree",
      memberEyebrow: "FAMILY MEMBER", editPerson: "Edit person", close: "Close",
      addPhoto: "Add a photo", addPhotoHint: "Choose an image from your device", selectedPhoto: "Selected photo",
      fullName: "Full name", namePlaceholder: "e.g. Maya Chen",
      dob: "Date of birth", dod: "Date of passing", ifApplicable: "(if applicable)",
      about: "A little about them", aboutPlaceholder: "A favorite memory, what they do, or anything you want to remember...",
      cancel: "Cancel", savePerson: "Save person",
      connectEyebrow: "MAKE A CONNECTION", connectTitle: "Explain their relationship",
      connectCopy: "Choose two people and describe how the first is related to the second.",
      thisPerson: "This person", isThe: "Is the", ofThisPerson: "Of this person",
      saveRelationship: "Save relationship",
      sentence: "{a} is the {rel} of {b}",
      preview: "{sentence}. This description will appear in your tree.",
      previewNone: "Choose two different people to connect.",
      connectRelatives: "Connect relatives",
      genAbove: "{n} generations above", genAbove1: "1 generation above",
      genBelow: "{n} generations below", genBelow1: "1 generation below",
      genStart: "Starting generation",
      relationships: "Family relationships",
      removeRelationship: "Remove relationship: {s}",
      editName: "Edit {name}", removeName: "Remove {name}",
      saveFailed: "Could not save. Remove a large photo or export a backup first.",
      needTwo: "Add at least two people before connecting relatives.",
      confirmDelete: "Remove {name} from the tree? Their connections will also be removed.",
      thisPersonLower: "this person",
      dodBeforeDob: "Date of passing must be after the date of birth.",
      personUpdated: "Person updated.", personAdded: "Person added.",
      chooseImage: "Choose an image file.", imageOpenFail: "That image could not be opened.", photoReadFail: "Could not read that photo.",
      samePerson: "Choose two different people for a relationship.",
      relExists: "That relationship is already in your tree.",
      relAdded: "Relationship added.",
      excelMissing: "Excel support didn't load. Put xlsx-lite.js in the same folder as index.html, then reload.",
      addPeopleFirst: "Add people first, or download the Excel template.",
      excelDownloaded: "Excel file downloaded. Open the Guide sheet for instructions.",
      excelFailed: "Could not create the Excel file. Please try again.",
      templateDownloaded: "Template downloaded. Replace the example rows with your family.",
      importErrors: "Nothing was imported. Please fix these items in the Excel file:",
      andMore: "…and {n} more.",
      confirmExcelImport: "Import {p} people and {c} connections? This replaces the tree currently in the app.",
      excelImported: "Excel file imported. Add photos with the pencil icon.",
      excelReadFail: "Could not read that file. Use an .xlsx file based on the template.",
      treeExported: "Tree exported. Keep the file somewhere safe.",
      confirmJsonImport: "Replace the family tree on this device with the imported file?",
      jsonImported: "Family tree imported.",
      jsonImportFail: "Could not import that file. Choose a valid family tree export.",
      confirmClear: "Permanently remove every person and relationship from this browser? Export a backup first if you want to keep a copy.",
      cleared: "This tree has been cleared.",
      // tree view
      ageLived: "Lived {n} years", ageLived1: "Lived 1 year", age: "Age {n}",
      born: "Born {date}",
      edgeChild: "child",
      parentTitle: "{parents} → parent of {child}",
      and: " & ",
      edgeOf: "{rel} of {name}",
      nodeAria: "{name}. Show how everyone is related to {name}",
      panelHint: "Click anyone in the tree to see how every relative is connected to them.",
      panelItem: "{other} is {selected}’s <strong>{rel}</strong>",
      workedOut: "worked out",
      workedOutTitle: "Not entered directly; worked out from parent, sibling and spouse links",
      panelNone: "No relatives are connected to {name} yet. Use <strong>Connect relatives</strong> to link them to the family.",
      panelTitle: "How everyone is related to {name}",
      clearSelection: "Clear selection",
      legend: "Line key", legendChild: "parent to child", legendOther: "other relative (points to the person named)",
      zoomOut: "Zoom out", zoomIn: "Zoom in", zoomReset: "Reset",
      unknown: "Unknown",
      marriageDate: "Date of marriage", optional: "(optional)", marriedOn: "married {date}",
      legendMarriage: "year under ♥ = year of marriage", marriageSaved: "Marriage date saved.",
      branchName: "Show {name}'s branch", showBranch: "Show only this branch",
      branchBanner: "Showing the branch of <strong>{name}</strong>: parents, spouse, children and everyone below. Use <strong>Export tree as PDF</strong> to print just this branch.",
      showWhole: "Show whole tree", branchTitle: "Branch of {name}",
      spouseField: "Spouse / partner", noSpouse: "— None —",
      marriageNeedsSpouse: "Choose the spouse / partner for this date of marriage."
    },
	    kn: {
      docTitle: "Kinfolk — ನಿಮ್ಮ ಕುಟುಂಬ, ಒಂದಾಗಿ",
      brandHome: "Kinfolk ಮುಖಪುಟ",
      langGroup: "ಭಾಷೆ",
      saved: "ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ",
      menu: "ರಫ್ತು / ಆಮದು ▾",
      exportExcel: "Excel ಗೆ ರಫ್ತು ಮಾಡಿ", exportExcelHint: "ಹಂತ-ಹಂತದ ಮಾರ್ಗದರ್ಶಿ ಹಾಳೆಯೊಂದಿಗೆ ನಿಮ್ಮ ವಂಶವೃಕ್ಷ",
      template: "Excel ಟೆಂಪ್ಲೇಟ್ ಡೌನ್‌ಲೋಡ್", templateHint: "ಅನುಸರಿಸಲು ಉದಾಹರಣೆಯಿರುವ ಖಾಲಿ ಹಾಳೆಗಳು",
      importExcel: "Excel ನಿಂದ ಆಮದು ಮಾಡಿ", importExcelHint: "ನಿಮ್ಮ .xlsx ಫೈಲ್‌ನಿಂದ ವೃಕ್ಷವನ್ನು ಬದಲಾಯಿಸುತ್ತದೆ",
      backup: "ಬ್ಯಾಕಪ್ (JSON)", backupHint: "ಫೋಟೋಗಳನ್ನು ಒಳಗೊಂಡಿದೆ",
      restore: "ಬ್ಯಾಕಪ್ ಮರುಸ್ಥಾಪಿಸಿ (JSON)", restoreHint: "ಬ್ಯಾಕಪ್‌ನಿಂದ ವೃಕ್ಷವನ್ನು ಬದಲಾಯಿಸುತ್ತದೆ",
      eyebrow: "ನಿಮ್ಮ ಕುಟುಂಬ, ಒಂದಾಗಿ",
      headline: "ಪ್ರತಿ ಕೊಂಬೆಗೂ ಒಂದು ಕಥೆಯಿದೆ.",
      introCopy: "ನಿಮ್ಮ ಕುಟುಂಬವನ್ನು ನಿಮ್ಮದಾಗಿಸುವ ವ್ಯಕ್ತಿಗಳು, ಕ್ಷಣಗಳು ಮತ್ತು ಸಂಬಂಧಗಳನ್ನು ಒಟ್ಟುಗೂಡಿಸಿ.",
      addPerson: "ವ್ಯಕ್ತಿಯನ್ನು ಸೇರಿಸಿ",
      workspace: "ವಂಶವೃಕ್ಷದ ಕಾರ್ಯಕ್ಷೇತ್ರ",
      treeHeading: "ನಿಮ್ಮ ವಂಶವೃಕ್ಷ",
      countEmpty: "ನಿಮ್ಮ ಕುಟುಂಬದ ಕಥೆ ಇಲ್ಲಿಂದ ಆರಂಭ.",
      countPeople: "{n} ಜನರು", countPerson: "1 ವ್ಯಕ್ತಿ",
      countConnections: "{n} ಸಂಬಂಧಗಳು", countConnection: "1 ಸಂಬಂಧ",
      viewGroup: "ಕುಟುಂಬವನ್ನು ಹೇಗೆ ತೋರಿಸಬೇಕು ಎಂದು ಆರಿಸಿ", viewTree: "ವೃಕ್ಷ", viewList: "ಪಟ್ಟಿ",
      emptyTitle: "ಪ್ರತಿ ಕುಟುಂಬವೂ ಒಂದು ಕಥೆಯಿಂದ ಆರಂಭವಾಗುತ್ತದೆ",
      emptyCopy: "ನಿಮ್ಮ ವೃಕ್ಷ ಆರಂಭಿಸಲು ಯಾರನ್ನಾದರೂ ಸೇರಿಸಿ. ಸಂಬಂಧಿಕರನ್ನು ಜೋಡಿಸಿ, ಫೋಟೋ, ಜನ್ಮದಿನ ಮತ್ತು ಟಿಪ್ಪಣಿಗಳನ್ನು ಯಾವಾಗ ಬೇಕಾದರೂ ಸೇರಿಸಬಹುದು.",
      addFirst: "ಮೊದಲ ವ್ಯಕ್ತಿಯನ್ನು ಸೇರಿಸಿ",
      privacy: "ನಿಮ್ಮ ಕುಟುಂಬದ ವಿವರಗಳು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಇರುತ್ತವೆ.",
      clearTree: "ಈ ವೃಕ್ಷವನ್ನು ಅಳಿಸಿ",
      memberEyebrow: "ಕುಟುಂಬದ ಸದಸ್ಯ", editPerson: "ವ್ಯಕ್ತಿಯ ವಿವರ ತಿದ್ದಿ", close: "ಮುಚ್ಚಿ",
      addPhoto: "ಫೋಟೋ ಸೇರಿಸಿ", addPhotoHint: "ನಿಮ್ಮ ಸಾಧನದಿಂದ ಚಿತ್ರವನ್ನು ಆರಿಸಿ", selectedPhoto: "ಆಯ್ಕೆ ಮಾಡಿದ ಫೋಟೋ",
      fullName: "ಪೂರ್ಣ ಹೆಸರು", namePlaceholder: "ಉದಾ: ಆಶಾ ರಾವ್",
      dob: "ಜನ್ಮ ದಿನಾಂಕ", dod: "ನಿಧನದ ದಿನಾಂಕ", ifApplicable: "(ಅನ್ವಯಿಸಿದರೆ)",
      about: "ಅವರ ಬಗ್ಗೆ ಸ್ವಲ್ಪ", aboutPlaceholder: "ನೆಚ್ಚಿನ ನೆನಪು, ಅವರ ಕೆಲಸ, ಅಥವಾ ನೀವು ನೆನಪಿಡಲು ಬಯಸುವ ಯಾವುದಾದರೂ...",
      cancel: "ರದ್ದುಮಾಡಿ", savePerson: "ವ್ಯಕ್ತಿಯನ್ನು ಉಳಿಸಿ",
      connectEyebrow: "ಸಂಬಂಧ ಜೋಡಿಸಿ", connectTitle: "ಅವರ ಸಂಬಂಧವನ್ನು ವಿವರಿಸಿ",
      connectCopy: "ಇಬ್ಬರನ್ನು ಆರಿಸಿ, ಮೊದಲನೆಯವರು ಎರಡನೆಯವರಿಗೆ ಏನಾಗಬೇಕು ಎಂದು ತಿಳಿಸಿ.",
      thisPerson: "ಈ ವ್ಯಕ್ತಿ", isThe: "ಇವರ ಸಂಬಂಧ", ofThisPerson: "ಈ ವ್ಯಕ್ತಿಗೆ",
      saveRelationship: "ಸಂಬಂಧವನ್ನು ಉಳಿಸಿ",
      sentence: "{a} ಅವರು {b} ಅವರ {rel}",
      preview: "{sentence}. ಈ ವಿವರಣೆ ನಿಮ್ಮ ವೃಕ್ಷದಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.",
      previewNone: "ಜೋಡಿಸಲು ಇಬ್ಬರು ಬೇರೆ ವ್ಯಕ್ತಿಗಳನ್ನು ಆರಿಸಿ.",
      connectRelatives: "ಸಂಬಂಧಿಕರನ್ನು ಜೋಡಿಸಿ",
      genAbove: "{n} ತಲೆಮಾರು ಮೇಲೆ", genAbove1: "1 ತಲೆಮಾರು ಮೇಲೆ",
      genBelow: "{n} ತಲೆಮಾರು ಕೆಳಗೆ", genBelow1: "1 ತಲೆಮಾರು ಕೆಳಗೆ",
      genStart: "ಆರಂಭಿಕ ತಲೆಮಾರು",
      relationships: "ಕುಟುಂಬ ಸಂಬಂಧಗಳು",
      removeRelationship: "ಸಂಬಂಧ ತೆಗೆದುಹಾಕಿ: {s}",
      editName: "{name} ವಿವರ ತಿದ್ದಿ", removeName: "{name} ತೆಗೆದುಹಾಕಿ",
      saveFailed: "ಉಳಿಸಲಾಗಲಿಲ್ಲ. ದೊಡ್ಡ ಫೋಟೋ ತೆಗೆದುಹಾಕಿ ಅಥವಾ ಮೊದಲು ಬ್ಯಾಕಪ್ ರಫ್ತು ಮಾಡಿ.",
      needTwo: "ಸಂಬಂಧ ಜೋಡಿಸುವ ಮೊದಲು ಕನಿಷ್ಠ ಇಬ್ಬರನ್ನು ಸೇರಿಸಿ.",
      confirmDelete: "{name} ಅವರನ್ನು ವೃಕ್ಷದಿಂದ ತೆಗೆದುಹಾಕಬೇಕೇ? ಅವರ ಸಂಬಂಧಗಳೂ ತೆಗೆದುಹೋಗುತ್ತವೆ.",
      thisPersonLower: "ಈ ವ್ಯಕ್ತಿ",
      dodBeforeDob: "ನಿಧನದ ದಿನಾಂಕ ಜನ್ಮ ದಿನಾಂಕದ ನಂತರ ಇರಬೇಕು.",
      personUpdated: "ವ್ಯಕ್ತಿಯ ವಿವರ ನವೀಕರಿಸಲಾಗಿದೆ.", personAdded: "ವ್ಯಕ್ತಿಯನ್ನು ಸೇರಿಸಲಾಗಿದೆ.",
      chooseImage: "ಚಿತ್ರ ಫೈಲ್ ಆರಿಸಿ.", imageOpenFail: "ಆ ಚಿತ್ರವನ್ನು ತೆರೆಯಲಾಗಲಿಲ್ಲ.", photoReadFail: "ಆ ಫೋಟೋವನ್ನು ಓದಲಾಗಲಿಲ್ಲ.",
      samePerson: "ಸಂಬಂಧಕ್ಕಾಗಿ ಇಬ್ಬರು ಬೇರೆ ವ್ಯಕ್ತಿಗಳನ್ನು ಆರಿಸಿ.",
      relExists: "ಆ ಸಂಬಂಧ ಈಗಾಗಲೇ ನಿಮ್ಮ ವೃಕ್ಷದಲ್ಲಿದೆ.",
      relAdded: "ಸಂಬಂಧ ಸೇರಿಸಲಾಗಿದೆ.",
      excelMissing: "Excel ಬೆಂಬಲ ಲೋಡ್ ಆಗಲಿಲ್ಲ. xlsx-lite.js ಅನ್ನು index.html ಇರುವ ಫೋಲ್ಡರ್‌ನಲ್ಲಿ ಇಟ್ಟು ಮರುಲೋಡ್ ಮಾಡಿ.",
      addPeopleFirst: "ಮೊದಲು ವ್ಯಕ್ತಿಗಳನ್ನು ಸೇರಿಸಿ, ಅಥವಾ Excel ಟೆಂಪ್ಲೇಟ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ.",
      excelDownloaded: "Excel ಫೈಲ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ. ಸೂಚನೆಗಳಿಗಾಗಿ Guide ಹಾಳೆಯನ್ನು ತೆರೆಯಿರಿ.",
      excelFailed: "Excel ಫೈಲ್ ರಚಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
      templateDownloaded: "ಟೆಂಪ್ಲೇಟ್ ಡೌನ್‌ಲೋಡ್ ಆಗಿದೆ. ಉದಾಹರಣೆ ಸಾಲುಗಳ ಬದಲು ನಿಮ್ಮ ಕುಟುಂಬದ ವಿವರ ತುಂಬಿ.",
      importErrors: "ಏನನ್ನೂ ಆಮದು ಮಾಡಲಾಗಿಲ್ಲ. Excel ಫೈಲ್‌ನಲ್ಲಿ ಈ ತಪ್ಪುಗಳನ್ನು ಸರಿಪಡಿಸಿ:",
      andMore: "…ಮತ್ತು ಇನ್ನೂ {n}.",
      confirmExcelImport: "{p} ಜನರು ಮತ್ತು {c} ಸಂಬಂಧಗಳನ್ನು ಆಮದು ಮಾಡಬೇಕೇ? ಇದು ಈಗಿರುವ ವೃಕ್ಷವನ್ನು ಬದಲಾಯಿಸುತ್ತದೆ.",
	        excelImported: "Excel ಫೈಲ್ ಆಮದು ಆಗಿದೆ. ಪೆನ್ಸಿಲ್ ಐಕಾನ್ ಬಳಸಿ ಫೋಟೋ ಸೇರಿಸಿ.",
      excelReadFail: "ಆ ಫೈಲ್ ಓದಲಾಗಲಿಲ್ಲ. ಟೆಂಪ್ಲೇಟ್ ಆಧಾರಿತ .xlsx ಫೈಲ್ ಬಳಸಿ.",
      treeExported: "ವೃಕ್ಷ ರಫ್ತು ಆಗಿದೆ. ಫೈಲ್ ಅನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ಇಡಿ.",
      confirmJsonImport: "ಈ ಸಾಧನದಲ್ಲಿರುವ ವಂಶವೃಕ್ಷವನ್ನು ಆಮದು ಮಾಡಿದ ಫೈಲ್‌ನಿಂದ ಬದಲಾಯಿಸಬೇಕೇ?",
      jsonImported: "ವಂಶವೃಕ್ಷ ಆಮದು ಆಗಿದೆ.",
      jsonImportFail: "ಆ ಫೈಲ್ ಆಮದು ಮಾಡಲಾಗಲಿಲ್ಲ. ಸರಿಯಾದ ವಂಶವೃಕ್ಷ ಬ್ಯಾಕಪ್ ಆರಿಸಿ.",
      confirmClear: "ಈ ಬ್ರೌಸರ್‌ನಿಂದ ಎಲ್ಲ ವ್ಯಕ್ತಿಗಳು ಮತ್ತು ಸಂಬಂಧಗಳನ್ನು ಶಾಶ್ವತವಾಗಿ ತೆಗೆದುಹಾಕಬೇಕೇ? ಪ್ರತಿ ಬೇಕಿದ್ದರೆ ಮೊದಲು ಬ್ಯಾಕಪ್ ರಫ್ತು ಮಾಡಿ.",
      cleared: "ಈ ವೃಕ್ಷವನ್ನು ಅಳಿಸಲಾಗಿದೆ.",
      ageLived: "{n} ವರ್ಷ ಬಾಳಿದರು", ageLived1: "1 ವರ್ಷ ಬಾಳಿದರು", age: "ವಯಸ್ಸು {n}",
      born: "ಜನನ {date}",
      edgeChild: "ಮಗು",
      parentTitle: "{parents} → {child} ಅವರ ತಂದೆ/ತಾಯಿ",
      and: " ಮತ್ತು ",
      edgeOf: "{name} ಅವರ {rel}",
      nodeAria: "{name}. ಎಲ್ಲರೂ {name} ಅವರಿಗೆ ಹೇಗೆ ಸಂಬಂಧಿಸಿದ್ದಾರೆ ಎಂದು ತೋರಿಸಿ",
      panelHint: "ಪ್ರತಿಯೊಬ್ಬ ಸಂಬಂಧಿಕರೂ ಹೇಗೆ ಸಂಬಂಧಿಸಿದ್ದಾರೆ ಎಂದು ನೋಡಲು ವೃಕ್ಷದಲ್ಲಿ ಯಾರನ್ನಾದರೂ ಕ್ಲಿಕ್ ಮಾಡಿ.",
      panelItem: "{other} ಅವರು {selected} ಅವರ <strong>{rel}</strong>",
      workedOut: "ಲೆಕ್ಕಹಾಕಲಾಗಿದೆ",
      workedOutTitle: "ನೇರವಾಗಿ ನಮೂದಿಸಿಲ್ಲ; ತಂದೆ-ತಾಯಿ, ಸಹೋದರ ಮತ್ತು ಸಂಗಾತಿ ಸಂಬಂಧಗಳಿಂದ ಲೆಕ್ಕಹಾಕಲಾಗಿದೆ",
      panelNone: "{name} ಅವರಿಗೆ ಇನ್ನೂ ಯಾವ ಸಂಬಂಧಿಕರೂ ಜೋಡಣೆಯಾಗಿಲ್ಲ. ಕುಟುಂಬಕ್ಕೆ ಜೋಡಿಸಲು <strong>ಸಂಬಂಧಿಕರನ್ನು ಜೋಡಿಸಿ</strong> ಬಳಸಿ.",
      panelTitle: "ಎಲ್ಲರೂ {name} ಅವರಿಗೆ ಹೇಗೆ ಸಂಬಂಧಿಸಿದ್ದಾರೆ",
      clearSelection: "ಆಯ್ಕೆ ತೆರವುಗೊಳಿಸಿ",
      legend: "ರೇಖೆಗಳ ಸೂಚಿ", legendChild: "ತಂದೆ-ತಾಯಿಯಿಂದ ಮಗುವಿಗೆ", legendOther: "ಇತರ ಸಂಬಂಧಿ (ಹೆಸರಿಸಿದ ವ್ಯಕ್ತಿಯತ್ತ ಬಾಣ)",
      zoomOut: "ಚಿಕ್ಕದಾಗಿಸಿ", zoomIn: "ದೊಡ್ಡದಾಗಿಸಿ", zoomReset: "ಮರುಹೊಂದಿಸಿ",
      unknown: "ಅಜ್ಞಾತ",
      marriageDate: "ವಿವಾಹ ದಿನಾಂಕ", optional: "(ಐಚ್ಛಿಕ)", marriedOn: "ವಿವಾಹ {date}",
      legendMarriage: "♥ ಕೆಳಗಿನ ವರ್ಷ = ವಿವಾಹದ ವರ್ಷ", marriageSaved: "ವಿವಾಹ ದಿನಾಂಕ ಉಳಿಸಲಾಗಿದೆ.",
      branchName: "{name} ಅವರ ಶಾಖೆ ತೋರಿಸಿ", showBranch: "ಈ ಶಾಖೆಯನ್ನು ಮಾತ್ರ ತೋರಿಸಿ",
      branchBanner: "<strong>{name}</strong> ಅವರ ಶಾಖೆ ತೋರಿಸಲಾಗುತ್ತಿದೆ: ತಂದೆ-ತಾಯಿ, ಸಂಗಾತಿ, ಮಕ್ಕಳು ಮತ್ತು ಅವರ ಕೆಳಗಿನ ಎಲ್ಲರೂ. ಈ ಶಾಖೆಯನ್ನು ಮಾತ್ರ ಮುದ್ರಿಸಲು <strong>ವೃಕ್ಷವನ್ನು PDF ಆಗಿ ರಫ್ತು ಮಾಡಿ</strong> ಬಳಸಿ.",
      showWhole: "ಸಂಪೂರ್ಣ ವೃಕ್ಷ ತೋರಿಸಿ", branchTitle: "{name} ಅವರ ಶಾಖೆ",
      spouseField: "ಪತಿ / ಪತ್ನಿ", noSpouse: "— ಯಾರೂ ಇಲ್ಲ —",
      marriageNeedsSpouse: "ಈ ವಿವಾಹ ದಿನಾಂಕಕ್ಕಾಗಿ ಪತಿ / ಪತ್ನಿಯನ್ನು ಆರಿಸಿ."
    }
  };

  let lang = "en";
  try { lang = root.localStorage && root.localStorage.getItem(LANG_KEY) === "kn" ? "kn" : "en"; } catch (error) { lang = "en"; }

  // Replaces {name} placeholders. Values are inserted as given, so escape them first when building HTML.
  function t(key, vars) {
    const template = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
    return vars ? template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : template;
  }

  function rel(type) {
    return REL[lang][type] || REL.en[type] || type;
  }

  function setLang(next) {
    lang = next === "kn" ? "kn" : "en";
    try { root.localStorage && root.localStorage.setItem(LANG_KEY, lang); } catch (error) { /* storage unavailable */ }
  }

  // Where each fixed piece of index.html text lives. Modes:
  // text = whole text, aria = aria-label, placeholder, last = last text node (after an icon),
  // label = first text node of the <label> that wraps the element.
  const STATIC_TEXT = [
    [".brand", "aria", "brandHome"],
    [".save-status", "last", "saved"],
    ["#data-menu > summary", "text", "menu"],
    ["#export-excel-button strong", "text", "exportExcel"], ["#export-excel-button small", "text", "exportExcelHint"],
    ["#template-button strong", "text", "template"], ["#template-button small", "text", "templateHint"],
    ['label[for="import-excel-file"] strong', "text", "importExcel"], ['label[for="import-excel-file"] small', "text", "importExcelHint"],
    ["#export-button strong", "text", "backup"], ["#export-button small", "text", "backupHint"],
    ['label[for="import-file"] strong', "text", "restore"], ['label[for="import-file"] small', "text", "restoreHint"],
    [".lang-toggle", "aria", "langGroup"],
    [".intro .eyebrow", "text", "eyebrow"], [".intro h1", "text", "headline"], [".intro-copy", "text", "introCopy"],
    ["#add-person-button", "last", "addPerson"],
    [".workspace", "aria", "workspace"],
    [".workspace-head h2", "text", "treeHeading"],
    [".workspace-head .view-toggle", "aria", "viewGroup"],
    ['[data-view="tree"]', "text", "viewTree"], ['[data-view="list"]', "text", "viewList"],
    [".tree-footer > span", "last", "privacy"],
    ["#clear-button", "text", "clearTree"],
    ["#person-dialog .eyebrow", "text", "memberEyebrow"],
    ["[data-close].icon-button", "aria", "close"],
    [".photo-picker strong", "text", "addPhoto"], [".photo-picker small", "text", "addPhotoHint"],
    ["#person-name", "label", "fullName"], ["#person-name", "placeholder", "namePlaceholder"],
    ["#person-dob", "label", "dob"],
    ["#person-dod", "label", "dod"], ["#person-dialog .optional", "text", "ifApplicable"],
    ["#person-notes", "label", "about"], ["#person-notes", "placeholder", "aboutPlaceholder"],
    ["#person-dialog .dialog-actions .button-quiet", "text", "cancel"],
    ['#person-form [type="submit"]', "text", "savePerson"],
    ["#relationship-dialog .eyebrow", "text", "connectEyebrow"],
    ["#relationship-dialog .dialog-header h2", "text", "connectTitle"],
    ["#relationship-dialog .dialog-copy", "text", "connectCopy"],
    ["#relationship-from", "label", "thisPerson"],
    ["#relationship-type", "label", "isThe"],
    ["#relationship-to", "label", "ofThisPerson"],
    ["#relationship-dialog .dialog-actions .button-quiet", "text", "cancel"],
    ['#relationship-form [type="submit"]', "text", "saveRelationship"]
  ];

  function setTextNode(el, which, value) {
    const nodes = [...el.childNodes].filter((node) => node.nodeType === 3 && node.textContent.trim());
    const node = which === "first" ? nodes[0] : nodes[nodes.length - 1];
    if (node) node.textContent = which === "first" ? `${value} ` : ` ${value}`;
    else if (which === "first") el.insertBefore(el.ownerDocument.createTextNode(`${value} `), el.firstChild);
    else el.appendChild(el.ownerDocument.createTextNode(` ${value}`));
  }

  // Translates the fixed text in index.html, then marks the active language button.
  function applyStatic(doc) {
    doc.documentElement.lang = lang;
    doc.title = t("docTitle");
    for (const [selector, mode, key] of STATIC_TEXT) {
      doc.querySelectorAll(selector).forEach((el) => {
        if (mode === "text") el.textContent = t(key);
        else if (mode === "aria") el.setAttribute("aria-label", t(key));
        else if (mode === "placeholder") el.placeholder = t(key);
        else if (mode === "last") setTextNode(el, "last", t(key));
        else if (mode === "label" && el.closest("label")) setTextNode(el.closest("label"), "first", t(key));
      });
    }
    doc.querySelectorAll("#relationship-type option").forEach((option) => { option.textContent = rel(option.value); });
    doc.querySelectorAll("[data-lang]").forEach((el) => el.setAttribute("aria-pressed", String(el.dataset.lang === lang)));
  }

  const api = {
    t, rel, setLang, applyStatic,
    get lang() { return lang; },
    get locale() { return lang === "kn" ? "kn-IN" : undefined; }
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.KinfolkI18n = api;
})(typeof globalThis !== "undefined" ? globalThis : this);