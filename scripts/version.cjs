const { readFileSync, writeFileSync } = require( 'node:fs' );
const path = require( 'node:path' );
const config = require( './plugin-config.cjs' );

const projectRoot = path.resolve( __dirname, '..' );
const read = ( filename ) =>
	readFileSync( path.join( projectRoot, filename ), 'utf8' );
const versionPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const headerPattern = /^([ \t]*\*[ \t]+Version:[ \t]*)(\S+)/m;
const constantPattern = new RegExp(
	`(define\\(\\s*'${ config.versionConstant }',\\s*')([^']+)`
);
const stableTagPattern = /^(Stable tag:[ \t]*)(\S+)/m;

function validateVersions( version ) {
	if ( ! versionPattern.test( version ) ) {
		throw new Error(
			`Expected a stable version X.Y.Z, received ${ version }.`
		);
	}

	const packageJson = JSON.parse( read( 'package.json' ) );
	const packageLock = JSON.parse( read( 'package-lock.json' ) );
	const plugin = read( config.pluginFile );
	const versions = {
		'package.json': packageJson.version,
		'package-lock.json': packageLock.version,
		'package-lock.json root package': packageLock.packages?.[ '' ]?.version,
		'plugin header': plugin.match( headerPattern )?.[ 2 ],
		'plugin version constant': plugin.match( constantPattern )?.[ 2 ],
		'README.txt stable tag':
			read( 'README.txt' ).match( stableTagPattern )?.[ 2 ],
	};

	for ( const filename of config.versionFiles ) {
		versions[ filename ] = JSON.parse( read( filename ) ).version;
	}

	for ( const [ source, value ] of Object.entries( versions ) ) {
		if ( value !== version ) {
			throw new Error(
				`${ source } must be ${ version }, received ${ value }.`
			);
		}
	}
}

function setVersion( version ) {
	if ( ! versionPattern.test( version ) ) {
		throw new Error(
			`Usage: npm run version:set -- X.Y.Z (received ${ version }).`
		);
	}

	const updates = new Map();
	function updateJson( filename, update ) {
		const source = read( filename );
		const data = JSON.parse( source );
		update( data );
		const newline = source.includes( '\r\n' ) ? '\r\n' : '\n';
		updates.set(
			filename,
			`${ JSON.stringify( data, null, '\t' ) }\n`.replace(
				/\n/g,
				newline
			)
		);
	}

	updateJson( 'package.json', ( data ) => {
		data.version = version;
	} );
	updateJson( 'package-lock.json', ( data ) => {
		data.version = version;
		data.packages[ '' ].version = version;
	} );
	for ( const filename of config.versionFiles ) {
		updateJson( filename, ( data ) => {
			data.version = version;
		} );
	}

	function replaceVersion( source, pattern, filename ) {
		if ( ! pattern.test( source ) ) {
			throw new Error( `Missing version field in ${ filename }.` );
		}
		return source.replace(
			pattern,
			( match, prefix ) => `${ prefix }${ version }`
		);
	}

	let plugin = read( config.pluginFile );
	plugin = replaceVersion( plugin, headerPattern, config.pluginFile );
	plugin = replaceVersion( plugin, constantPattern, config.pluginFile );
	updates.set( config.pluginFile, plugin );
	updates.set(
		'README.txt',
		replaceVersion( read( 'README.txt' ), stableTagPattern, 'README.txt' )
	);

	// Read and validate every target before writing any changes.
	for ( const [ filename, content ] of updates ) {
		writeFileSync( path.join( projectRoot, filename ), content );
	}
	validateVersions( version );
	console.log(
		`Set all version fields to ${ version }. Update CHANGELOG.md and the README.txt changelog before releasing.`
	);
}

module.exports = { read, validateVersions };

if ( require.main === module ) {
	setVersion( process.argv[ 2 ] );
}
