const { readdirSync, statSync } = require( 'node:fs' );
const path = require( 'node:path' );
const AdmZip = require( 'adm-zip' );
const config = require( './plugin-config.cjs' );

const projectRoot = path.resolve( __dirname, '..' );
const archive = new AdmZip();

for ( const filename of config.requiredBuildFiles ) {
	if (
		! statSync( path.join( projectRoot, filename ), {
			throwIfNoEntry: false,
		} )?.isFile()
	) {
		throw new Error(
			`Missing ${ filename }. Run npm run plugin-zip to build the assets first.`
		);
	}
}

function addDirectory( directory ) {
	const entries = readdirSync( path.join( projectRoot, directory ), {
		withFileTypes: true,
	} ).sort( ( first, second ) => first.name.localeCompare( second.name ) );

	for ( const entry of entries ) {
		const relativePath = path.posix.join( directory, entry.name );

		if ( entry.isDirectory() ) {
			addDirectory( relativePath );
		} else if ( entry.isFile() && ! /\.md$/i.test( entry.name ) ) {
			addFile( relativePath );
		}
	}
}

function addFile( relativePath ) {
	archive.addLocalFile(
		path.join( projectRoot, relativePath ),
		path.posix.join( config.slug, path.posix.dirname( relativePath ) )
	);
}

for ( const directory of config.directories ) {
	addDirectory( directory );
}

for ( const file of [ config.pluginFile, ...config.files ] ) {
	addFile( file );
}

const filename = `${ config.slug }.zip`;
archive.writeZip( path.join( projectRoot, filename ) );
console.log( `Built ${ filename } (${ archive.getEntryCount() } files).` );
