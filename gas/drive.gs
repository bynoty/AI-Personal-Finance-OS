/**
 * Google Drive Receipt Storage Controller
 */

function getOrCreateDriveFolder() {
  const folderName = 'AI_Personal_Finance_Receipts';
  const folders = DriveApp.getFoldersByName(folderName);
  
  if (folders.hasNext()) {
    return folders.next();
  } else {
    const newFolder = DriveApp.createFolder(folderName);
    newFolder.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return newFolder;
  }
}